import { useMemo, useSyncExternalStore } from 'react'

/** A small value in this browser's storage that components follow. */
const listeners = new Set<() => void>()

function listen(listener: () => void) {
  listeners.add(listener)
  addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    removeEventListener('storage', listener)
  }
}

export function store(key: string, value: unknown) {
  if (value === null) localStorage.removeItem(key)
  else localStorage.setItem(key, JSON.stringify(value))
  for (const listener of listeners) listener()
}

export function useStored<T>(key: string): T | null {
  const raw = useSyncExternalStore(listen, () => localStorage.getItem(key), () => null)
  return useMemo(() => {
    try {
      return JSON.parse(raw ?? 'null') as T | null
    } catch {
      return null
    }
  }, [raw])
}

const tick = (listener: () => void) => {
  const timer = setInterval(listener, 1000)
  return () => clearInterval(timer)
}
/** Seconds since 1970, once a second. Null while the server renders. */
export const useNow = () => useSyncExternalStore(tick, () => Math.floor(Date.now() / 1000), () => null)
