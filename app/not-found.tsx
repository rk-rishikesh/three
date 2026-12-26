import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="wrap py-24">
      <h1 className="text-5xl">There is no such case</h1>
      <p className="mt-4 mb-8 text-muted">The number in the link may be wrong.</p>
      <Link href="/" className="btn btn-main">Open a new one</Link>
    </main>
  )
}
