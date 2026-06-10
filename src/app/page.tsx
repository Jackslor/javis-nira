import Link from 'next/link'

import { isDevBypassEnabled } from '@/lib/dev/bypass'

const FEATURES = [
  {
    title: 'Launch campaigns',
    description:
      'Brands create campaigns, set goals and budgets, and reach creators who fit their audience.',
  },
  {
    title: 'Find the right creators',
    description:
      'Discover creators, review applications, and build partnerships in one marketplace.',
  },
  {
    title: 'Earn rewards',
    description:
      'Creators apply to campaigns, deliver content, and get rewarded. Members unlock deals and benefits.',
  },
] as const

const HomePage = () => {
  const devBypass = isDevBypassEnabled()

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      {devBypass ? (
        <div className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-center text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          Dev mode: skip sign-up and test portals at{' '}
          <Link href="/dev" className="font-semibold underline underline-offset-2">
            /dev
          </Link>
          {' '}or go directly to{' '}
          <Link
            href="/brand/dashboard"
            className="font-semibold underline underline-offset-2"
          >
            Brand dashboard
          </Link>
          .
        </div>
      ) : null}
      {/* Hero */}
      <section className="px-6 py-16 sm:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Javis / Nira
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            The marketplace where brands and creators grow together
          </h1>
          <p className="mt-4 max-w-xl text-lg text-zinc-600 sm:text-xl dark:text-zinc-400">
            Connect with partners, run campaigns, and reward your community — all
            on one platform built for brands, creators, and members.
          </p>

          <div className="mt-10 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link
              href="/sign-up?role=brand"
              className="inline-flex h-12 items-center justify-center rounded-lg bg-zinc-900 px-8 text-base font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:focus-visible:outline-zinc-50"
              aria-label="I'm a Brand — sign up"
            >
              I&apos;m a Brand
            </Link>
            <Link
              href="/sign-up?role=creator"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-zinc-300 bg-white px-8 text-base font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-50"
              aria-label="I'm a Creator — sign up"
            >
              I&apos;m a Creator
            </Link>
          </div>
          <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>

      {/* Features */}
      <section
        className="border-t border-zinc-200 bg-white px-6 py-16 dark:border-zinc-800 dark:bg-zinc-900"
        aria-labelledby="features-heading"
      >
        <div className="mx-auto max-w-5xl">
          <h2
            id="features-heading"
            className="text-center text-2xl font-bold tracking-tight sm:text-3xl"
          >
            What you can do on Javis / Nira
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-zinc-600 dark:text-zinc-400">
            A single platform for campaign collaboration, creator discovery, and
            member rewards.
          </p>

          <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-700 dark:bg-zinc-950"
              >
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {feature.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}

export default HomePage
