import { expect, test } from 'vitest'
import { fromHex, seal, toHex } from '@/lib/seal'

/** The same numbers as `the_seal_matches_the_app` in the contract's tests. */
test('the seal matches the contract', async () => {
  const salt = new Uint8Array(32).fill(7)
  const player = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7'
  expect(toHex(await seal(salt, 1, 3))).toBe('a14411799cc10d1b95e1ff0430e99634164c2d17c208e7884311dcadbbe5352b')
  expect(toHex(await seal(salt, 1, 3, player))).toBe('b97fd0f56b91972bb711dfbc52951b855e74e810a77ae15f857202ba129888e7')
})

test('hex goes both ways', () => {
  expect(toHex(fromHex('00ff10'))).toBe('00ff10')
})
