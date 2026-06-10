import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { searchCreators } from '@/actions/creators'
import SignOutButton from '@/components/auth/SignOutButton'
import CreatorSearchForm from '@/components/brand/CreatorSearchForm'

export const dynamic = 'force-dynamic'

type BrandCreatorsPageProps = {
  searchParams: Promise<{ category?: string; q?: string }>
}

const BrandCreatorsPage = async ({ searchParams }: BrandCreatorsPageProps) => {
  const { category, q } = await searchParams
  const result = await searchCreators({ category, keyword: q })

  if (result.error === 'You must be signed in') {
    redirect('/login')
  }

  if (result.error || !result.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {result.error ?? 'Something went wrong'}
        </p>
      </div>
    )
  }

  const creators = result.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/brand/dashboard"
              className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
            >
              ← Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Find creators</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Search the creator pool by category or keyword
            </p>
          </div>
          <SignOutButton />
        </div>

        <Suspense fallback={null}>
          <CreatorSearchForm />
        </Suspense>

        {creators.length === 0 ? (
          <p className="mt-10 text-center text-zinc-500 dark:text-zinc-400">
            No creators match your search.
          </p>
        ) : (
          <ul className="mt-10 space-y-4">
            {creators.map((creator) => (
              <li
                key={creator.id}
                className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {creator.fullName ?? 'Creator'}
                    </h2>
                    <p className="mt-1 text-sm capitalize text-zinc-500">
                      {creator.contentCategory}
                    </p>
                  </div>
                </div>
                {creator.bio ? (
                  <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
                    {creator.bio}
                  </p>
                ) : null}
                {creator.socialHandles ? (
                  <dl className="mt-3 flex flex-wrap gap-3 text-xs text-zinc-500">
                    {Object.entries(creator.socialHandles).map(([platform, handle]) => (
                      <div key={platform}>
                        <dt className="inline capitalize">{platform}: </dt>
                        <dd className="inline text-zinc-700 dark:text-zinc-300">
                          {handle}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default BrandCreatorsPage
