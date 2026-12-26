'use client'
import Link from 'next/link'
import { useState } from 'react'
import { arg, call, fund, readPlayer, Refused, type Refusal } from '@/lib/chain'
import { usePlayer } from '@/lib/client/case'
import { connect, makeTestWallet, signWith, storeGuess, useGuess, useWallet, type Wallet } from '@/lib/client/wallet'
import { WINNERS } from '@/lib/config'
import { fromHex, randomSalt, seal, toHex } from '@/lib/seal'
import { SUSPECTS } from '@/lib/story'
import type { CaseView } from '@/lib/types'
import { Envelope } from './envelope'

const WHY: Partial<Record<Refusal, string>> = {
  closed: 'The case has closed, so the contract refused the guess.',
  already_done: 'This wallet has already done that.',
  no_prizes_left: 'All the prizes have been claimed.',
  wrong_guess: 'The contract compared your sealed guess with the answer, and they don’t match.',
}

const explain = (error: unknown) => {
  if (error instanceof Refused) return WHY[error.reason] ?? error.message
  const message = (error as { message?: string } | null)?.message ?? ''
  if (/declin|reject|denied|cancel|closed the modal/i.test(message)) return 'Nothing was signed.'
  return 'That did not go through. Try again in a moment.'
}

/** Your guess, and what became of it. */
export function Verdict({ view, closed, onChange }: { view: CaseView; closed: boolean; onChange: () => void }) {
  const wallet = useWallet()
  const { data: player, again } = usePlayer(view.id, wallet?.address)
  const mine = useGuess(view.id, wallet?.address)
  const [pick, setPick] = useState<number | null>(null)
  const [busy, setBusy] = useState<string>()
  const [error, setError] = useState<string>()

  async function run(doing: string, action: () => Promise<unknown>) {
    setBusy(doing)
    setError(undefined)
    try {
      await action()
    } catch (failed) {
      setError(explain(failed))
    }
    await again()
    onChange()
    setBusy(undefined)
  }

  const sendGuess = (from: Wallet, suspect: number) => async () => {
    // One that got through although it looked like it failed must keep its salt.
    if ((await readPlayer(view.id, from.address)).guess) return
    const salt = randomSalt()
    storeGuess(view.id, from.address, { suspect, salt: toHex(salt) })
    const sealed = await seal(salt, view.id, suspect, from.address)
    const send = () => call(from.address, signWith(from), 'guess', arg.address(from.address), arg.u32(view.id), arg.bytes(sealed))
    await send().catch(async (failed: unknown) => {
      // A new wallet has no account on testnet yet.
      if (!/not found/i.test((failed as Error).message)) throw failed
      await fund(from.address)
      await send()
    })
  }
  const claim = (from: Wallet, salt: string) => () => call(from.address, signWith(from), 'claim', arg.address(from.address), arg.u32(view.id), arg.bytes(fromHex(salt)))

  const revealed = view.culprit !== null
  const guessed = Boolean(player?.guess)
  const won = guessed && revealed && mine?.suspect === view.culprit
  const prize = `${view.prize / 1e7} XLM`

  return (
    <section id="verdict" className="scroll-mt-24">
      <Envelope open={revealed} className="mb-5 w-full" />

      {revealed ? (
        <div>
          <h2 className="text-4xl">It was {SUSPECTS[view.culprit!].name}</h2>
          <p className="mt-3">{view.ending}</p>
          <p className="mt-3 text-sm text-muted">The contract checked this name and its secret against the seal from before the first guess.</p>
        </div>
      ) : closed ? (
        <div aria-live="polite">
          <h2 className="text-3xl">Opening the envelope…</h2>
          <p className="mt-2 text-muted">The name is on its way to Stellar. This takes a few seconds.</p>
        </div>
      ) : (
        !guessed && <h2 className="text-3xl">Who did it?</h2>
      )}

      <div className="mt-4 grid gap-3">
        {!revealed && !closed && !guessed && (
          <fieldset disabled={Boolean(busy)} className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Your guess</legend>
            {SUSPECTS.map(({ slug, name }, index) => (
              <label key={slug} className="btn btn-line has-checked:border-lamp has-checked:text-lamp has-focus-visible:outline-3 has-focus-visible:outline-[#35a9ff]">
                <input type="radio" name="guess" className="sr-only" checked={pick === index} onChange={() => setPick(index)} />
                {name}
              </label>
            ))}
          </fieldset>
        )}

        {!wallet && !closed && (
          <>
            <p className="text-muted">A guess is signed by a Stellar wallet, so the prize goes to you.</p>
            <button type="button" className="btn btn-main" disabled={Boolean(busy)} onClick={() => run('Making a test wallet…', makeTestWallet)}>Play with a test wallet</button>
            <button type="button" className="btn btn-line" disabled={Boolean(busy)} onClick={() => run('Connecting…', connect)}>Connect my own wallet</button>
          </>
        )}

        {wallet && !closed && player && !guessed && (
          <button type="button" className="btn btn-main" disabled={Boolean(busy) || pick === null} onClick={() => pick !== null && run('Sealing your guess on Stellar…', sendGuess(wallet, pick))}>
            {pick === null ? 'Pick a suspect' : `Seal my guess: ${SUSPECTS[pick].name}`}
          </button>
        )}

        {guessed && !revealed && (
          <p>
            <b>Your guess is sealed{mine ? `: ${SUSPECTS[mine.suspect].name}` : ''}.</b> On Stellar it is only a hash, so nobody can see it or copy it. Come back to this page in this browser to open it.
          </p>
        )}

        {revealed && guessed && (
          player?.paid ? (
            <p className="text-lg font-bold text-lamp">You were right, and the contract paid you {prize}.</p>
          ) : won && mine ? (
            view.left > 0 ? (
              <>
                <p className="text-lg font-bold">You were right.</p>
                <button type="button" className="btn btn-main" disabled={Boolean(busy)} onClick={() => wallet && run('Opening your guess…', claim(wallet, mine.salt))}>Claim {prize}</button>
              </>
            ) : (
              <p>You were right, but the first {WINNERS} have already claimed the prizes.</p>
            )
          ) : (
            <p>{mine ? `You guessed ${SUSPECTS[mine.suspect].name}. Not this time.` : 'Your guess was sealed in another browser. Open this page there to claim.'}</p>
          )
        )}

        {revealed && <Link href="/" className="btn btn-line">Open another case</Link>}
        <p role="status" className="min-h-6 text-sm">
          {busy ?? <span className="text-[#ff9aa9]">{error}</span>}
        </p>
      </div>
    </section>
  )
}
