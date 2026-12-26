import 'server-only'
import { CLUES, PEOPLE, sightingIf, SUSPECTS, type Clue, type Slug } from '@/lib/story'
import { env } from './env'

export type Line = { who: 'player' | 'suspect'; text: string }

const NAMES = SUSPECTS.map(({ slug, name }) => ({ slug, name }))
const nameOf = (slug: Slug) => NAMES.find((person) => person.slug === slug)!.name

/**
 * What a suspect is told before they answer. It holds what they would say anyway, and never who did
 * it. The culprit is not told either, so no question can get it out of them.
 */
export function promptFor(slug: Slug, culprit: Slug): string {
  const person = PEOPLE[slug]
  return `You are ${person.voice}
You live in a small, friendly town. Walt, a retired night bus driver, keeps his old bus, the N19, at the depot. Its brass bell went missing last night between ten and eleven. A player is asking you about it. The four people being asked are Omar, Jonah, Zuri and Bee. You do not know who took the bell.

What you say, if you are asked about it:
- Where you were: ${person.alibi}
- Who you can speak for: ${sightingIf(culprit, slug)}
- Candle wax: ${person.traces.wax.text}
- Masking tape: ${person.traces.tape.text}
- Orange paint: ${person.traces.paint.text}
- Soil: ${person.traces.soil.text}
- The bell: ${person.bell}
- Walt: ${person.walt}
- If you took it: ${person.denial}

Rules:
- Answer the question in one to three short sentences, in your own voice, in simple everyday English.
- Keep every time, place and name exactly as above. Never leave out a detail that answers the question.
- If the answer is not above, say you don't know. Never make up a time, a place, a clue or something you saw.
- Do not accuse anyone, confess, or guess who did it.
- Stay in character and keep it friendly. If the player is rude, sexual, or asks about something else, turn it back to the bell in one sentence.
- Only write what you say out loud. No actions, no names in front.`
}

const CLUE_WORDS: Record<Clue, RegExp> = {
  wax: /\b(wax|candles?)\b/,
  tape: /\b(tape|masking|sticky)\b/,
  paint: /\b(paint(ed|ing|s)?|orange)\b/,
  soil: /\b(soil|dirt|mud|earth|plants?)\b/,
}

/** Finds the hand-written answer to a question. Used when no model is connected or it does not answer. */
export function scriptedAnswer(slug: Slug, culprit: Slug, question: string): string {
  const person = PEOPLE[slug]
  const q = question.toLowerCase().replaceAll('’', "'")
  const saw = sightingIf(culprit, slug)
  for (const clue of Object.keys(CLUES) as Clue[]) if (CLUE_WORDS[clue].test(q)) return person.traces[clue].text
  const other = NAMES.find((one) => one.slug !== slug && new RegExp(`\\b${one.slug}\\b`).test(q))
  if (other) return other.slug === person.saw.whom ? saw : `I can’t speak for ${other.name}. The only one I can tell you about is ${nameOf(person.saw.whom)}.`
  if (/\b(see|saw|seen|notice|anyone|anybody|others|somebody|someone|who|hear|heard)\b/.test(q)) return saw
  if (/\b(where|alibi|doing|between|ten|eleven|last night|time)\b/.test(q)) return person.alibi
  if (/\b(did you|you did|was it you|steal|stole|take it|took it|guilty|confess|lying|lie)\b/.test(q)) return person.denial
  if (/\bwalt\b/.test(q)) return person.walt
  if (/\b(bell|bus|n19)\b/.test(q)) return person.bell
  if (/^\W*(hi|hello|hey)\b/.test(q)) return person.hello
  return 'I don’t know about that. Ask me where I was, who I saw, or what was found on the step.'
}

const WAIT_MS = 12_000

/** One answer from a suspect. `ai` is false when it came from the script. */
export async function ask(slug: Slug, culprit: Slug, question: string, before: Line[]): Promise<{ text: string; ai: boolean }> {
  const scripted = () => ({ text: scriptedAnswer(slug, culprit, question), ai: false })
  const { LLM_BASE_URL: url, LLM_API_KEY: key, LLM_MODEL: model } = env()
  if (!url || !model) return scripted()
  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(key && { authorization: `Bearer ${key}` }) },
      body: JSON.stringify({
        model,
        max_tokens: 400,
        messages: [
          { role: 'system', content: promptFor(slug, culprit) },
          ...before.map(({ who, text }) => ({ role: who === 'player' ? 'user' : 'assistant', content: text })),
          { role: 'user', content: question },
        ],
      }),
      signal: AbortSignal.timeout(WAIT_MS),
    })
    if (!response.ok) throw new Error(`The model answered ${response.status}`)
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] }
    const text = (body.choices?.[0]?.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim()
    if (!text || text.length > 700) throw new Error('The model gave nothing usable')
    return { text, ai: true }
  } catch (error) {
    console.error('Falling back to the script:', error instanceof Error ? error.message : error)
    return scripted()
  }
}
