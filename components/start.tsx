'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Length } from '@/lib/config'
import { post } from '@/lib/client/api'

const CHOICES: { length: Length; label: string }[] = [
  { length: 'quick', label: '5 minutes' },
  { length: 'hour', label: '1 hour' },
  { length: 'day', label: '1 day' },
]

export function Start() {
  const router = useRouter()
  const [length, setLength] = useState<Length>('quick')
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false })

  async function open() {
    setState({ busy: true })
    try {
      const { id } = await post<{ id: number }>('/api/cases', { length })
      router.push(`/case/${id}`)
    } catch (error) {
      setState({ busy: false, error: (error as Error).message })
    }
  }

  return (
    <div className="max-w-md">
      <fieldset disabled={state.busy}>
        <legend className="mb-2 font-semibold">Guessing stays open for</legend>
        <div className="grid grid-cols-3 gap-2">
          {CHOICES.map((choice) => (
            <label key={choice.length} className="btn btn-line bg-ink/60 px-2 has-checked:border-lamp has-checked:text-lamp has-focus-visible:outline-3 has-focus-visible:outline-[#35a9ff]">
              <input type="radio" name="length" className="sr-only" checked={length === choice.length} onChange={() => setLength(choice.length)} />
              {choice.label}
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" className="btn btn-main mt-3 w-full text-lg" onClick={open} disabled={state.busy}>
        {state.busy ? 'Sealing the answer on Stellar…' : 'Open a case'}
      </button>
      <p role="status" className="mt-2 min-h-6 text-[#ff9aa9]">{state.error}</p>
    </div>
  )
}
