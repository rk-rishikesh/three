import { useCallback, useEffect, useState } from 'react'
import { readPlayer, readRecord, type Entry } from '../chain'
import type { CaseView } from '../types'
import { get, post } from './api'
import { useNow } from './stored'

const EVERY_MS = 10_000
const REVEAL_EVERY_MS = 5_000

/** Asks again on a timer, and right away when `again` is called. An answer that fails leaves the last one in place. */
function usePolled<T>(load: (() => Promise<T>) | null, everyMs: number) {
  const [state, setState] = useState<{ from: typeof load; data?: T; error?: string }>({ from: load })
  const again = useCallback(async () => {
    if (!load) return
    try {
      const data = await load()
      setState({ from: load, data })
    } catch (error) {
      setState((now) => ({ from: load, data: now.from === load ? now.data : undefined, error: (error as Error).message }))
    }
  }, [load])
  useEffect(() => {
    const first = setTimeout(again)
    const timer = setInterval(again, everyMs)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [again, everyMs])
  // What was loaded for another case or another player is not shown for this one.
  const mine = state.from === load
  return { data: mine ? state.data : undefined, error: mine ? state.error : undefined, again }
}

export function useCase(id: number) {
  const { data: view, error, again } = usePolled<CaseView>(useCallback(() => get<CaseView>(`/api/cases/${id}`), [id]), EVERY_MS)
  const now = useNow()
  const closed = Boolean(view && now !== null && now >= view.closes)
  const due = closed && view?.culprit === null

  // Whoever is looking when the time is up asks for the reveal. The ledger's clock can be a few seconds behind.
  useEffect(() => {
    if (!due) return
    let busy = false
    const reveal = async () => {
      if (busy) return
      busy = true
      await post(`/api/cases/${id}/reveal`).then(again, () => {})
      busy = false
    }
    void reveal()
    const timer = setInterval(reveal, REVEAL_EVERY_MS)
    return () => clearInterval(timer)
  }, [due, id, again])

  return { view, error, again, closed, secondsLeft: view && now !== null ? Math.max(0, view.closes - now) : null }
}

export const usePlayer = (id: number, address: string | undefined) =>
  usePolled(useMemoLoad(address ? () => readPlayer(id, address) : null, `${id}:${address}`), EVERY_MS)

export const useRecord = (id: number, closes: number) => usePolled<Entry[]>(useMemoLoad(() => readRecord(id, closes), `${id}:${closes}`), EVERY_MS)

/** Keeps the same function for as long as `key` stays the same. */
function useMemoLoad<T>(load: (() => Promise<T>) | null, key: string) {
  const [kept, setKept] = useState({ key, load })
  if (kept.key !== key) setKept({ key, load })
  return kept.key === key ? kept.load : load
}
