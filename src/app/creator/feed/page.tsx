import Link from 'next/link'
import { redirect } from 'next/navigation'

import { listCampaignFeed } from '@/actions/applications'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const CreatorFeedPage = async () => {
  const result = await listCampaignFeed()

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

  const campaigns = result.data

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
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Campaign feed</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Active campaigns open for applications
            </p>
          </div>
          <SignOutButton />
        </div>

        {campaigns.length === 0 ? (
          <p className="mt-10 text-center text-zinc-500 dark:text-zinc-400">
            No active campaigns right now. Check back soon.
          </p>
        ) : (
          <ul className="mt-10 space-y-4">
            {campaigns.map((campaign) => (
              <li key={campaign.id}>
                <Link
                  href={`/creator/campaigns/${campaign.id}`}
                  className="block rounded-xl border border-zinc-200 bg-white p-6 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                        {campaign.brandName}
                      </p>
                      <h2 className="mt-1 text-lg font-semibold">{campaign.name}</h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-950 dark:text-green-200">
                      Active
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {campaign.description}
                  </p>
                  <dl className="mt-4 flex flex-wrap gap-4 text-xs text-zinc-500">
                    <div>
                      <dt className="inline">Reward: </dt>
                      <dd className="inline capitalize text-zinc-700 dark:text-zinc-300">
                        {campaign.rewardType}
                        {campaign.rewardAmount != null ? ` — $${campaign.rewardAmount}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline">Content: </dt>
                      <dd className="inline capitalize text-zinc-700 dark:text-zinc-300">
                        {campaign.contentTypeRequired}
                      </dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default CreatorFeedPage
