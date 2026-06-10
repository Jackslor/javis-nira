import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getCreatorEarnings } from '@/actions/applications'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const CreatorEarningsPage = async () => {
  const result = await getCreatorEarnings()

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

  const { pending, approved, paid, items } = result.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/creator/dashboard"
              className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
            >
              ← Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Earnings</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Manual reward tracking — payouts handled outside the platform
            </p>
          </div>
          <SignOutButton />
        </div>

        <dl className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <dt className="text-sm text-zinc-500">Pending</dt>
            <dd className="mt-1 text-2xl font-bold">${pending.toFixed(2)}</dd>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <dt className="text-sm text-zinc-500">Approved</dt>
            <dd className="mt-1 text-2xl font-bold">${approved.toFixed(2)}</dd>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <dt className="text-sm text-zinc-500">Paid</dt>
            <dd className="mt-1 text-2xl font-bold">${paid.toFixed(2)}</dd>
          </div>
        </dl>

        {items.length === 0 ? (
          <p className="mt-10 text-center text-zinc-500 dark:text-zinc-400">
            No accepted campaigns with rewards yet.
          </p>
        ) : (
          <ul className="mt-10 space-y-3">
            {items.map((item) => (
              <li
                key={item.applicationId}
                className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <span className="font-medium">{item.campaignName}</span>
                <div className="text-right text-sm">
                  <p className="capitalize text-zinc-500">{item.rewardStatus}</p>
                  <p className="font-semibold">
                    {item.rewardAmount != null ? `$${item.rewardAmount}` : '—'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default CreatorEarningsPage
