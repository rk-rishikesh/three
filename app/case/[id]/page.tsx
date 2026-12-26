import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Case } from '@/components/case'
import { toId } from '@/lib/server/http'

export async function generateMetadata({ params }: PageProps<'/case/[id]'>): Promise<Metadata> {
  return { title: `Case ${(await params).id}` }
}

export default async function CasePage({ params }: PageProps<'/case/[id]'>) {
  const id = toId((await params).id)
  if (id === null) notFound()
  return <Case id={id} />
}
