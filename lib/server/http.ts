import 'server-only'

export const fail = (status: number, error: string) => Response.json({ error }, { status })

/** Case numbers are whole numbers that fit the contract's u32. */
export function toId(value: string): number | null {
  const id = /^\d{1,10}$/.test(value) ? Number(value) : 0
  return id > 0 && id < 2 ** 32 ? id : null
}

const seen = new Map<string, number[]>()
/** Counts in this server's memory, so several servers each count on their own. Enough to stop a loop from emptying the host's account. */
export function tooMany(request: Request, what: string, most: number, minutes: number): boolean {
  const key = `${what}:${request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'}`
  const since = Date.now() - minutes * 60_000
  const times = (seen.get(key) ?? []).filter((time) => time > since)
  if (times.length >= most) return true
  if (seen.size > 10_000) seen.clear()
  seen.set(key, [...times, Date.now()])
  return false
}

export async function guarded(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run()
  } catch (error) {
    console.error(error)
    return fail(502, 'Stellar testnet did not answer. Try again in a moment.')
  }
}
