'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { useCase } from '@/lib/client/case'
import { Interview, type Talk } from './interview'
import { Record } from './record'
import { Verdict } from './verdict'
import { WalletChip } from './wallet-chip'

const clock = (seconds: number) => {
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`
}

export function Case({ id }: { id: number }) {
  const { view, error, again, closed, secondsLeft } = useCase(id)
  const [talks, setTalks] = useState<Talk[]>([[], [], [], []])

  if (!view) {
    return (
      <main className="wrap py-24" aria-live="polite">
        <h1 className="text-4xl">{error ? 'This case did not open' : 'Fetching the case file…'}</h1>
        {error && (
          <>
            <p className="mt-4 mb-8 text-muted">{error}</p>
            <div className="flex gap-3">
              <button type="button" className="btn btn-main" onClick={again}>Try again</button>
              <Link href="/" className="btn btn-line">Open a new one</Link>
            </div>
          </>
        )}
      </main>
    )
  }

  return (
    <main>
      <header className="sticky top-0 z-10 border-b border-line bg-ink">
        <div className="wrap flex min-h-16 items-center justify-between gap-4 py-2">
          <a href="#verdict" className="font-bold whitespace-nowrap" role="timer">
            {view.culprit !== null ? 'Case closed' : closed ? 'Time is up' : <>Closes in <span className="text-lamp tabular-nums">{clock(secondsLeft ?? 0)}</span></>}
          </a>
          <WalletChip />
        </div>
      </header>

      <div className="wrap grid items-start gap-x-10 gap-y-8 pt-8 lg:grid-cols-[1fr_22rem]">
        <div className="grid min-w-0 gap-8">
          <section className="rounded-lg bg-paper p-5 text-print sm:p-7">
            <h1 className="text-4xl sm:text-5xl">Who took the N19’s bell?</h1>
            <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr]">
              <Image src="/town/walt.webp" alt="Walt" width={88} height={88} className="size-22 rounded-full object-cover" />
              <div className="max-w-prose space-y-3">
                <p>
                  Walt, who drove the night bus for thirty years: “I polished the bell at ten and went for a cup of tea. When I came back at eleven, it was gone. Omar, Jonah, Zuri and Bee are the only ones with a key to the depot.”
                </p>
                <p>
                  <b>On the step of the bus:</b> {view.clue.text}
                </p>
              </div>
            </div>
            <h2 className="mt-6 mb-2 font-sans text-base font-bold">What you can count on</h2>
            <ul className="max-w-prose list-disc space-y-1 pl-5">
              <li>One of the four did it alone. Only that person lies: about where they were, and about taking it.</li>
              <li>If two stories don’t fit together, one of those two did it.</li>
              <li>The thing on the step came from whoever did it. More than one person could have it on them, so ask.</li>
            </ul>
          </section>

          <Interview id={id} clue={view.clue.kind} talks={talks} onTalk={(who, change) => setTalks((now) => now.map((talk, i) => (i === who ? change(talk) : talk)))} />
        </div>

        <aside className="grid min-w-0 gap-8 lg:sticky lg:top-24">
          <Verdict view={view} closed={closed} onChange={again} />
          <Record view={view} />
        </aside>
      </div>
    </main>
  )
}
