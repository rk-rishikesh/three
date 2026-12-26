import Image from 'next/image'
import { Envelope } from '@/components/envelope'
import { Start } from '@/components/start'
import { PRIZE, WINNERS, XLM } from '@/lib/config'
import { SUSPECTS } from '@/lib/story'

const STEPS = [
  { title: 'Seal', text: 'Who did it is hashed with a random secret. The hash goes into a Stellar contract, along with the prize money.' },
  { title: 'Question', text: 'Ask the four suspects anything. One of them is lying about where they were.' },
  { title: 'Guess', text: 'Your guess is sealed too. Its hash includes your address, so nobody can copy it.' },
  { title: 'Reveal and claim', text: `The contract takes the name only if it fits the seal. Then it pays ${PRIZE / XLM} testnet XLM to each of the first ${WINNERS} who claim a correct guess.` },
]

export default function Home() {
  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <Image src="/town/depot.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[50%_42%] opacity-45" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/40 to-ink/30" />
        <div className="wrap grid items-center gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:py-24">
          <div>
            <p className="font-semibold text-lamp">The Weekly Case</p>
            <h1 className="mt-2 text-5xl sm:text-6xl lg:text-7xl">Who took the N19’s bell?</h1>
            <p className="mt-5 mb-8 max-w-prose text-lg">
              Walt’s old night bus has lost its brass bell, and four of the town’s AI residents had the chance to take it. The answer is locked on Stellar before you ask your first question, so nobody can change it, not even us.
            </p>
            <Start />
          </div>
          <Envelope className="mx-auto w-full max-w-md -rotate-2 drop-shadow-2xl max-md:hidden" />
        </div>
      </section>

      <section className="wrap py-10">
        <h2 className="mb-6 text-4xl">The four suspects</h2>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {SUSPECTS.map(({ slug, name, job }) => (
            <li key={slug}>
              <Image src={`/town/${slug}-full.webp`} alt={`${name}, a resident of the town`} width={450} height={800} sizes="(min-width: 768px) 25vw, 50vw" className="aspect-4/5 w-full rounded-lg object-cover object-top" />
              <h3 className="mt-3 text-lg font-bold">{name}</h3>
              <p className="text-muted">{job}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap py-10">
        <h2 className="mb-6 text-4xl">How a case runs</h2>
        <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, text }) => (
            <li key={title} className="border-t-4 border-lamp pt-3">
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 max-w-prose">
          <h3 className="text-lg font-bold">What the seal proves, and what it doesn’t</h3>
          <p className="mt-1 text-muted">
            It proves the answer was fixed before the first guess. It can’t prove that we kept it secret, or force us to reveal it. If we never reveal it, the prize money stays locked and we lose it too.
          </p>
        </div>
      </section>
    </main>
  )
}
