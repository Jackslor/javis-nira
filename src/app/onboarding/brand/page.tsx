'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'

import { completeBrandOnboarding } from '@/actions/profile'

const BrandOnboardingPage = () => {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)

    startTransition(async () => {
      const result = await completeBrandOnboarding({
        companyName: String(formData.get('companyName') ?? ''),
        industry: String(formData.get('industry') ?? '').trim() || undefined,
        website: String(formData.get('website') ?? '').trim() || undefined,
      })

      if (result?.error) {
        setError(result.error)
      }
    })
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-sm font-medium uppercase tracking-wide text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            Javis / Nira
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Brand profile</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Tell creators who you are before you launch your first campaign.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          noValidate
        >
          {error ? (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
            >
              {error}
            </p>
          ) : null}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="companyName"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Company name
              </label>
              <input
                id="companyName"
                name="companyName"
                type="text"
                required
                disabled={isPending}
                className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                placeholder="Acme Inc."
              />
            </div>

            <div>
              <label
                htmlFor="industry"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Industry <span className="text-zinc-400">(optional)</span>
              </label>
              <input
                id="industry"
                name="industry"
                type="text"
                disabled={isPending}
                className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                placeholder="e.g. Beauty, Tech, Fashion"
              />
            </div>

            <div>
              <label
                htmlFor="website"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Website <span className="text-zinc-400">(optional)</span>
              </label>
              <input
                id="website"
                name="website"
                type="url"
                disabled={isPending}
                className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                placeholder="https://example.com"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:focus-visible:outline-zinc-50"
            aria-label={isPending ? 'Saving profile' : 'Continue to dashboard'}
          >
            {isPending ? 'Saving…' : 'Continue to dashboard'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default BrandOnboardingPage
