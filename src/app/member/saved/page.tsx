import Link from 'next/link'
import { redirect } from 'next/navigation'

import { listSavedDeals } from '@/actions/deals'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const SavedDealsPage = async () => {
  const result = await listSavedDeals()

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
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Saved deals</h1>
          </div>
          <SignOutButton />
        </div>

        {deals.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="text-zinc-500 dark:text-zinc-400">
              You haven&apos;t saved any deals yet.
            </p>
            <Link
              href="/member/deals"
              className="mt-4 inline-flex text-sm font-semibold underline"
            >
              Browse deals
            </Link>
          </div>
        ) : (
          <ul className="mt-10 space-y-4">
            {deals.map((deal) => (
              <li key={deal.id}>
                <Link
                  href={`/member/deals/${deal.id}`}
                  className="block rounded-xl border border-zinc-200 bg-white p-6 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <p className="text-xs text-zinc-500">{deal.brandName}</p>
                  <h2 className="mt-1 text-lg font-semibold">{deal.dealTitle}</h2>
                  <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {deal.dealDescription}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default SavedDealsPage
