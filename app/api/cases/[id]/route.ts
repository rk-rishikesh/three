import { findCase } from '@/lib/server/host'
import { fail, guarded, toId } from '@/lib/server/http'
import { truthOf } from '@/lib/server/truth'
import { clueIf, CLUES, PEOPLE, SUSPECTS } from '@/lib/story'
import type { CaseView } from '@/lib/types'

/** What everybody may know about a case. Who did it is read from the contract, so it is only here after the reveal. */
export async function GET(_request: Request, context: RouteContext<'/api/cases/[id]'>) {
  const id = toId((await context.params).id)
  if (id === null) return fail(404, 'There is no such case.')
  return guarded(async () => {
    const found = await findCase(id)
    if (!found) return fail(404, 'There is no such case.')
    const clue = clueIf(SUSPECTS[truthOf(id).culprit].slug)
    const view: CaseView = {
      id,
      seal: found.seal,
      closes: found.closes,
      prize: Number(found.prize),
      left: found.left,
      clue: { kind: clue, text: CLUES[clue] },
      culprit: found.culprit,
      ending: found.culprit === null ? null : PEOPLE[SUSPECTS[found.culprit].slug].ending,
    }
    return Response.json(view)
  })
}
