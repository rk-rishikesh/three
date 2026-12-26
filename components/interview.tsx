'use client'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { post } from '@/lib/client/api'
import { ABOUT_CLUE, SUGGESTED, SUSPECTS, type Clue } from '@/lib/story'

type Line = { who: 'player' | 'suspect'; text: string; scripted?: boolean }
export type Talk = Line[]

export function Interview({ id, clue, talks, onTalk }: { id: number; clue: Clue; talks: Talk[]; onTalk: (who: number, change: (talk: Talk) => Talk) => void }) {
  const [who, setWho] = useState(0)
  const [question, setQuestion] = useState('')
  const [waiting, setWaiting] = useState<number | null>(null)
  const [error, setError] = useState<string>()
  const list = useRef<HTMLDivElement>(null)
  const suspect = SUSPECTS[who]
  const talk = talks[who]
  const scripted = talk.some((line) => line.scripted)

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [talk.length, who, waiting])

  async function askThem(text: string) {
    const asked = text.trim()
    if (!asked || waiting !== null) return
    const before = talk.slice(-8).map((line) => ({ who: line.who, text: line.text }))
    setError(undefined)
    setWaiting(who)
    setQuestion('')
    onTalk(who, (now) => [...now, { who: 'player', text: asked }])
    try {
      const answer = await post<{ text: string; ai: boolean }>(`/api/cases/${id}/ask`, { suspect: who, question: asked, before })
      onTalk(who, (now) => [...now, { who: 'suspect', text: answer.text, scripted: !answer.ai }])
    } catch (failed) {
      onTalk(who, (now) => now.slice(0, -1))
      setQuestion(asked)
      setError((failed as Error).message)
    }
    setWaiting(null)
  }

  const chips = [SUGGESTED[0], SUGGESTED[1], ABOUT_CLUE[clue], ...SUGGESTED.slice(2)]

  return (
    <section>
      <h2 className="mb-4 text-3xl">Question the suspects</h2>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {SUSPECTS.map(({ slug, name, accent }, index) => (
          <button
            key={slug}
            type="button"
            aria-pressed={who === index}
            onClick={() => setWho(index)}
            className="rounded-lg border-2 bg-card p-1.5 pb-2 text-left"
            style={{ borderColor: who === index ? accent : 'transparent' }}
          >
            <Image src={`/town/${slug}-full.webp`} alt="" width={300} height={300} sizes="180px" className="aspect-square w-full rounded object-cover object-[50%_18%]" />
            <span className="mt-1.5 block px-1 font-bold">{name}</span>
            <span className="block px-1 text-sm text-muted">{talks[index].length ? `${talks[index].filter((line) => line.who === 'player').length} asked` : 'Not asked'}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-lg bg-card">
        <div ref={list} className="h-64 space-y-3 sm:h-80 overflow-y-auto p-4 sm:p-5" aria-live="polite" tabIndex={0} role="log" aria-label={`What ${suspect.name} said`}>
          {!talk.length && waiting !== who && <p className="text-muted">{suspect.job}. Ask {suspect.name} something.</p>}
          {talk.map((line, index) =>
            line.who === 'player' ? (
              <p key={index} className="ml-auto w-fit max-w-[85%] rounded-lg bg-raised px-4 py-2.5">{line.text}</p>
            ) : (
              <p key={index} className="max-w-[85%] py-1 text-lg">
                <b className="block text-base" style={{ color: suspect.accent }}>{suspect.name}</b>
                {line.text}
              </p>
            ),
          )}
          {waiting === who && <p className="text-muted">{suspect.name} is thinking…</p>}
        </div>
        <div className="border-t border-line p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button key={chip} type="button" className="min-h-10 rounded-md bg-raised px-3 py-1.5 text-left text-sm hover:bg-[#2c2c35] disabled:opacity-50" disabled={waiting !== null} onClick={() => askThem(chip)}>
                {chip}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void askThem(question)
            }}
          >
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={300}
              aria-label={`Ask ${suspect.name}`}
              placeholder={`Ask ${suspect.name} in your own words`}
              className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-ink px-3 placeholder:text-muted"
            />
            <button className="btn btn-line" disabled={waiting !== null || !question.trim()}>Ask</button>
          </form>
          <p role="status" className="text-sm text-[#ff9aa9] not-empty:mt-2">{error}</p>
          {scripted && <p className="mt-2 text-sm text-muted">No AI model is answering right now, so these answers are written in advance.</p>}
        </div>
      </div>
    </section>
  )
}
