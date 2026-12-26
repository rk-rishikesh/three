import 'server-only'
import { randomInt } from 'node:crypto'
import { Keypair, TransactionBuilder, type xdr } from '@stellar/stellar-sdk'
import { arg, call, ledgerTime, readCase, Refused, type ChainCase, type Sign } from '@/lib/chain'
import { PASSPHRASE, PRIZE, WINNERS } from '@/lib/config'
import { seal, toHex } from '@/lib/seal'
import { env } from './env'
import { truthOf } from './truth'

/** Signs as the host. One at a time: two transactions at once would use the same sequence number. */
let last: Promise<unknown> = Promise.resolve()
function asHost(method: string, ...args: xdr.ScVal[]): Promise<string> {
  const keys = Keypair.fromSecret(env().HOST_SECRET_KEY)
  const sign: Sign = async (unsigned) => {
    const tx = TransactionBuilder.fromXDR(unsigned, PASSPHRASE)
    tx.sign(keys)
    return tx.toXDR()
  }
  const mine = last.then(() => call(keys.publicKey(), sign, method, ...args))
  last = mine.catch(() => {})
  return mine
}

export async function openCase(seconds: number): Promise<{ id: number; hash: string }> {
  const id = randomInt(1, 2 ** 32)
  const { culprit, salt } = truthOf(id)
  const closes = Math.floor(Date.now() / 1000) + seconds
  const hash = await asHost('open', arg.u32(id), arg.bytes(await seal(salt, id, culprit)), arg.u64(closes), arg.i128(PRIZE), arg.u32(WINNERS))
  return { id, hash }
}

/** A case that is on the chain and was sealed with this server's secret. */
export async function findCase(id: number): Promise<ChainCase | null> {
  const found = await readCase(id)
  if (!found) return null
  const { culprit, salt } = truthOf(id)
  return found.seal === toHex(await seal(salt, id, culprit)) ? found : null
}

/**
 * Publishes the answer once the case has closed by the ledger's own clock. That is checked first,
 * because even trying it out sends the name and the salt to a public Stellar server.
 */
export async function revealCase(id: number, closes: number): Promise<'revealed' | 'too_early'> {
  if ((await ledgerTime()) < closes) return 'too_early'
  const { culprit, salt } = truthOf(id)
  try {
    await asHost('reveal', arg.u32(id), arg.u32(culprit), arg.bytes(salt))
  } catch (error) {
    // Somebody else's request got there first.
    if (!(error instanceof Refused && error.reason === 'already_done')) throw error
  }
  return 'revealed'
}
