async function answer<T>(request: Promise<Response>): Promise<T> {
  const response = await request.catch(() => null)
  const body = (await response?.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response?.ok || !body) throw new Error(body?.error ?? 'Could not reach the town. Check your connection and try again.')
  return body
}

export const get = <T>(url: string) => answer<T>(fetch(url, { cache: 'no-store' }))
export const post = <T>(url: string, body: unknown = {}) =>
  answer<T>(fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }))
