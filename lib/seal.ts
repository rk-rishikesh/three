import { Address } from '@stellar/stellar-sdk'

/**
 * The same hash as `hash` in contracts/weekly-case/src/lib.rs:
 * salt (32 bytes), case (4), suspect (4), then the player's address as XDR for a guess.
 */
export async function seal(salt: Uint8Array, id: number, suspect: number, player?: string): Promise<Uint8Array> {
  const who = player ? xdrOf(player) : new Uint8Array()
  const bytes = new Uint8Array(40 + who.length)
  bytes.set(salt)
  const view = new DataView(bytes.buffer)
  view.setUint32(32, id)
  view.setUint32(36, suspect)
  bytes.set(who, 40)
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
}

const xdrOf = (address: string) => new Uint8Array(Address.fromString(address).toScVal().toXDR())

export const randomSalt = () => crypto.getRandomValues(new Uint8Array(32))
export const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
export const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16))
