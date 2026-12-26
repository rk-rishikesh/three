import { z } from 'zod'
import { ask } from '@/lib/server/ask'
import { findCase } from '@/lib/server/host'
import { fail, guarded, toId, tooMany } from '@/lib/server/http'
import { truthOf } from '@/lib/server/truth'
import { SUSPECTS } from '@/lib/story'

const Body = z.object({
  suspect: z.number().int().min(0).max(SUSPECTS.length - 1),
  question: z.string().trim().min(1).max(300),
  before: z.array(z.object({ who: z.enum(['player', 'suspect']), text: z.string().max(700) })).max(8),
})

export async function POST(request: Request, context: RouteContext<'/api/cases/[id]/ask'>) {
  const id = toId((await context.params).id)
  const body = Body.safeParse(await request.json().catch(() => null))
  if (id === null) return fail(404, 'There is no such case.')
  if (!body.success) return fail(400, 'Ask something in up to 300 characters.')
  if (tooMany(request, 'ask', 80, 10)) return fail(429, 'Give them a minute to breathe, then ask again.')
  return guarded(async () => {
    if (!(await findCase(id))) return fail(404, 'There is no such case.')
    const { suspect, question, before } = body.data
    return Response.json(await ask(SUSPECTS[suspect].slug, SUSPECTS[truthOf(id).culprit].slug, question, before))
  })
}
