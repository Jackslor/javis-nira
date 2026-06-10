'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'

import { completeCreatorOnboarding } from '@/actions/profile'

const CONTENT_CATEGORIES = [
  'Beauty',
  'Fashion',
  'Tech',
  'Lifestyle',
  'Food',
  'Fitness',
  'Gaming',
  'Other',
] as const

const CreatorOnboardingPage = () => {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)
    const instagram = String(formData.get('instagram') ?? '').trim()
    const tiktok = String(formData.get('tiktok') ?? '').trim()

    const socialHandles: Record<string, string> = {}

    if (instagram) {
      socialHandles.instagram = instagram
    }

    if (tiktok) {
      socialHandles.tiktok = tiktok
    }

    startTransition(async () => {
      const result = await completeCreatorOnboarding({
        bio: String(formData.get('bio') ?? '').trim() || undefined,
        contentCategory: String(formData.get('contentCategory') ?? ''),
        socialHandles:
          Object.keys(socialHandles).length > 0 ? socialHandles : undefined,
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
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Creator profile</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Help brands understand your style and audience.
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
                htmlFor="contentCategory"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Content category
              </label>
              <select
                id="contentCategory"
                name="contentCategory"
                required
                disabled={isPending}
                className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                defaultValue=""
              >
                <option value="" disabled>
                  Select a category
                </option>
                {CONTENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bio"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Bio <span className="text-zinc-400">(optional)</span>
              </label>
              <textarea
                id="bio"
                name="bio"
                rows={3}
                maxLength={500}
                disabled={isPending}
                className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                placeholder="What do you create? Who is your audience?"
              />
            </div>

            <div>
              <label
                htmlFor="instagram"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Instagram <span className="text-zinc-400">(optional)</span>
              </label>
              <input
                id="instagram"
                name="instagram"
                type="text"
                disabled={isPending}
                className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                placeholder="@yourhandle"
              />
            </div>

            <div>
              <label
                htmlFor="tiktok"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                TikTok <span className="text-zinc-400">(optional)</span>
              </label>
              <input
                id="tiktok"
                name="tiktok"
                type="text"
                disabled={isPending}
                className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                placeholder="@yourhandle"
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

export default CreatorOnboardingPage
