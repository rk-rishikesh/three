import { expect, test, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.stubEnv('CASE_SECRET', 'only-for-tests-only-for-tests-only-for-tests')
vi.stubEnv('HOST_SECRET_KEY', 'S-not-a-real-key')
const { truthOf } = await import('@/lib/server/truth')

test('a case always has the same answer', () => {
  expect(truthOf(7)).toEqual(truthOf(7))
  expect(truthOf(7).salt).toHaveLength(32)
  expect(truthOf(7).salt).not.toEqual(truthOf(8).salt)
})

test('everybody did it about equally often', () => {
  const times = [0, 0, 0, 0]
  for (let id = 1; id <= 4000; id++) times[truthOf(id).culprit]++
  for (const count of times) expect(count).toBeGreaterThan(850)
})
