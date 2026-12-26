/**
 * Plays one whole case on testnet with two new accounts, one right and one wrong, and checks that
 * the contract refuses what it should. Prints the transactions for the README. `pnpm play`
 */
import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk'
import { arg, call, fund, ledgerTime, readCase, readPlayer, readRecord, Refused, type Sign } from '@/lib/chain'
import { PASSPHRASE, txUrl } from '@/lib/config'
import { randomSalt, seal } from '@/lib/seal'
import { openCase, revealCase } from '@/lib/server/host'
import { truthOf } from '@/lib/server/truth'
import { SUSPECTS } from '@/lib/story'

const OPEN_FOR = 30

const signer = (keys: Keypair): Sign => async (unsigned) => {
  const tx = TransactionBuilder.fromXDR(unsigned, PASSPHRASE)
  tx.sign(keys)
  return tx.toXDR()
}
const show = (what: string, hash: string) => console.log(`${what.padEnd(8)} ${txUrl(hash)}`)

async function refuses(reason: string, run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    if (error instanceof Refused && error.reason === reason) return console.log(`refused  ${reason}`)
    throw error
  }
  throw new Error(`Should have been refused: ${reason}`)
}

const [right, wrong] = [Keypair.random(), Keypair.random()]
await Promise.all([fund(right.publicKey()), fund(wrong.publicKey())])

const { id, hash } = await openCase(OPEN_FOR)
console.log(`case     ${id}`)
show('seal', hash)
const { culprit } = truthOf(id)
const { closes } = (await readCase(id))!

const guess = async (keys: Keypair, suspect: number) => {
  const salt = randomSalt()
  const sealed = arg.bytes(await seal(salt, id, suspect, keys.publicKey()))
  const send = () => call(keys.publicKey(), signer(keys), 'guess', arg.address(keys.publicKey()), arg.u32(id), sealed)
  show('guess', await send())
  return { send, claim: () => call(keys.publicKey(), signer(keys), 'claim', arg.address(keys.publicKey()), arg.u32(id), arg.bytes(salt)) }
}
const [good, bad] = await Promise.all([guess(right, culprit), guess(wrong, (culprit + 1) % SUSPECTS.length)])
await refuses('already_done', good.send)
await refuses('not_revealed', good.claim)
if ((await revealCase(id, closes)) !== 'too_early') throw new Error('Revealed before closing time')

while ((await ledgerTime()) < closes) await new Promise((next) => setTimeout(next, 2_000))
await revealCase(id, closes)
console.log(`it was   ${SUSPECTS[(await readCase(id))!.culprit!].name}`)
show('payment', await good.claim())
await refuses('already_done', good.claim)
await refuses('wrong_guess', bad.claim)
if (!(await readPlayer(id, right.publicKey())).paid) throw new Error('The winner was not paid')

console.log('record')
for (const entry of await readRecord(id, closes)) show(entry.what, entry.hash)
