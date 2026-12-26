'use client'
import { disconnect, useWallet } from '@/lib/client/wallet'

export function WalletChip() {
  const wallet = useWallet()
  if (!wallet) return <span className="text-sm text-muted">No wallet yet</span>
  return (
    <span className="flex items-center gap-3 text-sm">
      <span className="font-mono whitespace-nowrap">{'test' in wallet.via && <span className="max-sm:sr-only">Test wallet </span>}{wallet.address.slice(0, 4)}…{wallet.address.slice(-4)}</span>
      <button type="button" className="min-h-10 underline underline-offset-4" onClick={disconnect}>Disconnect</button>
    </span>
  )
}
