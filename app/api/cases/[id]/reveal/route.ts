import { findCase, revealCase } from '@/lib/server/host'
import { fail, guarded, toId, tooMany } from '@/lib/server/http'

/** Anyone may ask for the reveal. It happens once, and only after closing time. */
export async function POST(request: Request, context: RouteContext<'/api/cases/[id]/reveal'>) {
  const id = toId((await context.params).id)
  if (id === null) return fail(404, 'There is no such case.')
  if (tooMany(request, 'reveal', 60, 10)) return fail(429, 'Try again in a few minutes.')
  return guarded(async () => {
    const found = await findCase(id)
    if (!found) return fail(404, 'There is no such case.')
    if (found.culprit === null && (await revealCase(id, found.closes)) === 'too_early') return fail(409, 'The case is still open.')
    return Response.json({ ok: true })
  })
}
