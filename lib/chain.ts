import { Account, BASE_FEE, Contract, nativeToScVal, rpc, scValToNative, TransactionBuilder, xdr } from '@stellar/stellar-sdk'
import { CONTRACT_ID, LONGEST, PASSPHRASE, RPC_URL } from './config'
import { toHex } from './seal'

/** Everything the app says to the contract. Used by the server for the host and by the browser for players. */
const server = new rpc.Server(RPC_URL)
const contract = new Contract(CONTRACT_ID)

/** In the order of `Error` in the contract, from 1. */
const REFUSALS = ['exists', 'no_case', 'closed', 'too_early', 'wrong_seal', 'not_revealed', 'wrong_guess', 'already_done', 'no_prizes_left', 'bad_input'] as const
export type Refusal = (typeof REFUSALS)[number]

/** The contract said no. */
export class Refused extends Error {
  constructor(readonly reason: Refusal) {
    super(`The contract refused: ${reason}`)
  }
}

export function refusalIn(message: string): Refusal | undefined {
  const code = /Error\(Contract, #(\d+)\)/.exec(message)?.[1]
  return code ? REFUSALS[Number(code) - 1] : undefined
}

export const arg = {
  u32: (value: number) => nativeToScVal(value, { type: 'u32' }),
  u64: (value: number) => nativeToScVal(value, { type: 'u64' }),
  i128: (value: bigint) => nativeToScVal(value, { type: 'i128' }),
  bytes: (value: Uint8Array) => nativeToScVal(value, { type: 'bytes' }),
  address: (value: string) => nativeToScVal(value, { type: 'address' }),
}

const build = (source: Account, method: string, args: xdr.ScVal[]) =>
  new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: PASSPHRASE }).addOperation(contract.call(method, ...args)).setTimeout(60).build()

const simulate = async (tx: ReturnType<typeof build>) => {
  const result = await server.simulateTransaction(tx)
  if (rpc.Api.isSimulationError(result)) {
    const reason = refusalIn(result.error)
    throw reason ? new Refused(reason) : new Error('Stellar could not run this')
  }
  return result
}

/** Reading costs nothing and needs no account, so any address will do as the source. */
async function read<T>(method: string, ...args: xdr.ScVal[]): Promise<T> {
  const nobody = new Account('GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF', '0')
  const { result } = await simulate(build(nobody, method, args))
  return scValToNative(result!.retval) as T
}

export type ChainCase = { seal: string; closes: number; prize: bigint; left: number; culprit: number | null }

export async function readCase(id: number): Promise<ChainCase | null> {
  try {
    const found = await read<{ seal: Uint8Array; closes: bigint; prize: bigint; left: number; culprit?: number | null }>('case_of', arg.u32(id))
    return { seal: toHex(found.seal), closes: Number(found.closes), prize: found.prize, left: found.left, culprit: found.culprit ?? null }
  } catch (error) {
    if (error instanceof Refused && error.reason === 'no_case') return null
    throw error
  }
}

export async function readPlayer(id: number, player: string): Promise<{ guess: string | null; paid: boolean }> {
  const [guess, paid] = await Promise.all([
    read<Uint8Array | null>('guess_of', arg.u32(id), arg.address(player)),
    read<boolean>('is_paid', arg.u32(id), arg.address(player)),
  ])
  return { guess: guess ? toHex(guess) : null, paid }
}

export type Sign = (xdr: string) => Promise<string>

/** Runs one contract call as `source` and waits until it is in a ledger. Returns the transaction hash. */
export async function call(source: string, sign: Sign, method: string, ...args: xdr.ScVal[]): Promise<string> {
  const tx = build(await server.getAccount(source), method, args)
  const ready = rpc.assembleTransaction(tx, await simulate(tx)).build()
  const signed = TransactionBuilder.fromXDR(await sign(ready.toXDR()), PASSPHRASE)
  const sent = await server.sendTransaction(signed)
  if (sent.status !== 'PENDING' && sent.status !== 'DUPLICATE') throw new Error(`Stellar did not take the transaction (${sent.status})`)
  const done = await server.pollTransaction(sent.hash, { attempts: 30, sleepStrategy: () => 1_000 })
  // It was simulated just before, so failing now means something changed in between, such as the last prize going.
  if (done.status !== 'SUCCESS') throw new Error(`The transaction did not go through (${done.status})`)
  return sent.hash
}

export type Entry = { what: 'opened' | 'guessed' | 'revealed' | 'claimed'; hash: string; at: string; player?: string }

/** What the contract has announced about a case, oldest first. The RPC keeps about a week of it. */
export async function readRecord(id: number, closes: number): Promise<Entry[]> {
  const latest = await server.getLatestLedger()
  // A ledger takes five to six seconds. Counting five reaches back a little further than needed.
  const back = Math.ceil((Math.max(0, Date.now() / 1000 - closes) + LONGEST) / 5) + 100
  const filters = [{ type: 'contract' as const, contractIds: [CONTRACT_ID], topics: [['*', arg.u32(id).toXDR('base64')]] }]
  const { oldestLedger } = await server.getHealth()
  const startLedger = Math.max(oldestLedger + 1, latest.sequence - back)
  const entries: Entry[] = []
  let page = await server.getEvents({ filters, startLedger, limit: 100 })
  // One request looks through a limited stretch of ledgers, so an empty page is not the end.
  for (let pages = 0; pages < 15; pages++) {
    for (const { topic, value, txHash, ledgerClosedAt } of page.events) {
      const data = scValToNative(value) as { player?: string } | null
      entries.push({ what: scValToNative(topic[0]) as Entry['what'], hash: txHash, at: ledgerClosedAt, player: data?.player })
    }
    if (ledgerOf(page.cursor) >= page.latestLedger) break
    page = await server.getEvents({ filters, cursor: page.cursor, limit: 100 })
  }
  return entries
}

/** The ledger is the upper half of a cursor's first number. */
const ledgerOf = (cursor: string) => Number(BigInt(cursor.split('-')[0]) >> 32n)

/** When the latest ledger closed, in seconds. The contract goes by this clock and no other. */
export const ledgerTime = async () => Number((await server.getLatestLedger()).closeTime)

/** Testnet's Friendbot gives a new account 10,000 XLM that is worth nothing. */
export const fund = (address: string) => server.fundAddress(address)
