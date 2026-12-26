import type { Metadata, Viewport } from 'next'
import { Big_Shoulders, Figtree } from 'next/font/google'
import Link from 'next/link'
import { contractUrl } from '@/lib/config'
import './globals.css'

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' })
// Next has no metrics for this one, so it cannot build a size-matched fallback.
const shoulders = Big_Shoulders({ subsets: ['latin'], variable: '--font-shoulders', adjustFontFallback: false })

export const metadata: Metadata = {
  title: { default: 'The Weekly Case', template: '%s · The Weekly Case' },
  description: 'A mystery in a town of AI residents. The answer is sealed on Stellar before anyone starts guessing.',
}
export const viewport: Viewport = { themeColor: '#0a0a0c', colorScheme: 'dark' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${figtree.variable} ${shoulders.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <div className="flex-1">{children}</div>
        <footer className="wrap mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-line py-6 text-sm text-muted">
          <Link href="/" className="underline underline-offset-4">The Weekly Case</Link>
          <a href={contractUrl} className="underline underline-offset-4">Contract on Stellar testnet</a>
          <span>Free to play. Testnet XLM has no value.</span>
        </footer>
      </body>
    </html>
  )
}
