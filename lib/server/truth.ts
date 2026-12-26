import 'server-only'
import { createHmac } from 'node:crypto'
import { CONTRACT_ID } from '@/lib/config'
import { SUSPECTS } from '@/lib/story'
import { env } from './env'

/**
 * Who did it, and the salt of the seal, worked out from the server's secret and the case number.
 * So there is no database to leak, and nothing in the public code says who it is.
 */
export function truthOf(id: number): { culprit: number; salt: Uint8Array } {
  const from = (what: string) => createHmac('sha256', env().CASE_SECRET).update(`${what}:${CONTRACT_ID}:${id}`).digest()
  // 2^32 divides evenly by four, so every suspect is equally likely.
  return { culprit: from('culprit').readUInt32BE(0) % SUSPECTS.length, salt: new Uint8Array(from('salt')) }
}
