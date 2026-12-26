'use client'
import { useRecord } from '@/lib/client/case'
import { txUrl } from '@/lib/config'
import type { Entry } from '@/lib/chain'
import type { CaseView } from '@/lib/types'

const WHAT: Record<Entry['what'], string> = { opened: 'Answer sealed', guessed: 'Guess sealed', revealed: 'Answer revealed', claimed: 'Prize paid' }
const short = (address: string) => `${address.slice(0, 4)}…${address.slice(-4)}`

/** Everything that happened to this case on Stellar, read straight from the network. */
export function Record({ view }: { view: CaseView }) {
  const { data: entries, error } = useRecord(view.id, view.closes)
  return (
    <section className="border-t border-line pt-5">
      <h2 className="font-sans text-lg font-bold">On Stellar</h2>
      <p className="mt-2 text-sm text-muted">Seal of the answer</p>
      <p className="hash">{view.seal}</p>
      <ol className="mt-4 divide-y divide-line">
        {entries?.map(({ what, hash, player }) => (
          <li key={`${hash}${what}`}>
            <a href={txUrl(hash)} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-between gap-3 text-sm hover:text-lamp">
              <span>{WHAT[what]}{player && <span className="text-muted"> {short(player)}</span>}</span>
              <span className="font-mono underline underline-offset-4">{hash.slice(0, 8)}</span>
            </a>
          </li>
        ))}
      </ol>
      {!entries && <p className="mt-3 text-sm text-muted">{error ? 'The record could not be read from Stellar just now.' : 'Reading the record…'}</p>}
    </section>
  )
}
