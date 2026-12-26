import { z } from 'zod'
import { LENGTHS } from '@/lib/config'
import { openCase } from '@/lib/server/host'
import { fail, guarded, tooMany } from '@/lib/server/http'

const Body = z.object({ length: z.enum(['quick', 'hour', 'day']) })

/** Opens a new case: picks who did it, seals it on Stellar and locks the prizes. */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return fail(400, 'Choose how long the case stays open.')
  if (tooMany(request, 'open', 6, 60)) return fail(429, 'That is a lot of cases. Try again in an hour.')
  return guarded(async () => Response.json(await openCase(LENGTHS[body.data.length]), { status: 201 }))
}
