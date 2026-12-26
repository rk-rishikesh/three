import { describe, expect, test, vi } from 'vitest'
import { promptFor, scriptedAnswer } from '@/lib/server/ask'
import { ABOUT_CLUE, clueIf, PEOPLE, sightingIf, SUGGESTED, SUSPECTS, witnessOf, type Clue } from '@/lib/story'

vi.mock('server-only', () => ({}))

const slugs = SUSPECTS.map(({ slug }) => slug)

describe.each(slugs)('when it was %s', (culprit) => {
  test('exactly one alibi is contradicted, and it is theirs', () => {
    const doubted = slugs.filter((slug) => sightingIf(culprit, witnessOf(slug)) === PEOPLE[witnessOf(slug)].saw.missing)
    expect(doubted).toEqual([culprit])
  })

  test('the clue settles whether the witness or the suspect is lying', () => {
    const clue = clueIf(culprit)
    const could = slugs.filter((slug) => PEOPLE[slug].traces[clue].fits)
    expect(could).toHaveLength(2)
    expect([culprit, witnessOf(culprit)].filter((slug) => could.includes(slug))).toEqual([culprit])
  })

  test('the script gives a player everything they need', () => {
    for (const slug of slugs) {
      expect(scriptedAnswer(slug, culprit, SUGGESTED[0])).toBe(PEOPLE[slug].alibi)
      expect(scriptedAnswer(slug, culprit, SUGGESTED[1])).toBe(sightingIf(culprit, slug))
      expect(scriptedAnswer(slug, culprit, SUGGESTED[2])).toBe(PEOPLE[slug].bell)
      expect(scriptedAnswer(slug, culprit, SUGGESTED[3])).toBe(PEOPLE[slug].denial)
      for (const clue of Object.keys(ABOUT_CLUE) as Clue[]) expect(scriptedAnswer(slug, culprit, ABOUT_CLUE[clue])).toBe(PEOPLE[slug].traces[clue].text)
    }
  })

  test('their own prompt is the one they get when they are innocent', () => {
    for (const other of slugs) if (PEOPLE[culprit].saw.whom !== other) expect(promptFor(culprit, culprit)).toBe(promptFor(culprit, other))
  })

  test('no prompt gives away the ending', () => {
    for (const slug of slugs) expect(promptFor(slug, culprit)).not.toMatch(/took it\.|culprit|guilty/i)
  })
})
