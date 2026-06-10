import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { listDeals } from '@/actions/deals'
import SignOutButton from '@/components/auth/SignOutButton'
import DealSearchForm from '@/components/member/DealSearchForm'

export const dynamic = 'force-dynamic'

type DealsPageProps = {
  searchParams: Promise<{ q?: string }>
}

const DealsPage = async ({ searchParams }: DealsPageProps) => {
  const { q } = await searchParams
  const result = await listDeals({ keyword: q })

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

  const deals = result.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/member/dashboard"
              className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
            >
              ← Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Deals</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Exclusive offers from brand campaigns
            </p>
          </div>
          <SignOutButton />
        </div>

        <Suspense fallback={null}>
          <DealSearchForm />
        </Suspense>

        {deals.length === 0 ? (
          <p className="mt-10 text-center text-zinc-500 dark:text-zinc-400">
            {q ? `No deals match "${q}".` : 'No deals available right now.'}
          </p>
        ) : (
          <ul className="mt-10 space-y-4">
            {deals.map((deal) => (
              <li key={deal.id}>
                <Link
                  href={`/member/deals/${deal.id}`}
                  className="block rounded-xl border border-zinc-200 bg-white p-6 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                        {deal.brandName}
                      </p>
                      <h2 className="mt-1 text-lg font-semibold">{deal.dealTitle}</h2>
                    </div>
                    {deal.isSaved ? (
                      <span className="shrink-0 text-xs font-medium text-zinc-500">Saved</span>
                    ) : null}
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {deal.dealDescription}
                  </p>
                  {deal.dealExpiresAt ? (
                    <p className="mt-3 text-xs text-zinc-500">
                      Expires {new Date(deal.dealExpiresAt).toLocaleDateString()}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/member/saved"
          className="mt-8 inline-flex text-sm font-semibold underline"
        >
          View saved deals
        </Link>
      </div>
    </div>
  )
}

export default DealsPage
