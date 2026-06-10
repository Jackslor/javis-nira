import Link from 'next/link'
import { redirect } from 'next/navigation'

import { listBrandCampaigns } from '@/actions/campaigns'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const statusStyles: Record<string, string> = {
  draft: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  active: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
  completed: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
}

const BrandCampaignsPage = async () => {
  const result = await listBrandCampaigns()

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
              href="/brand/dashboard"
              className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
            >
              ← Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Campaigns</h1>
          </div>
          <div className="flex gap-3">
            <Link
              href="/brand/campaigns/new"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900"
            >
              New campaign
            </Link>
            <SignOutButton />
          </div>
        </div>

        {campaigns.length === 0 ? (
          <p className="mt-12 text-center text-zinc-600 dark:text-zinc-400">
            No campaigns yet.{' '}
            <Link href="/brand/campaigns/new" className="font-semibold underline">
              Create your first campaign
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-8 space-y-3">
            {campaigns.map((campaign) => (
              <li key={campaign.id}>
                <Link
                  href={`/brand/campaigns/${campaign.id}`}
                  className="block rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-semibold">{campaign.name}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                        {campaign.description}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[campaign.status]}`}
                    >
                      {campaign.status}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                    {new Date(campaign.startsAt).toLocaleDateString()} –{' '}
                    {new Date(campaign.endsAt).toLocaleDateString()} · max{' '}
                    {campaign.maxCreators} creators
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

export default BrandCampaignsPage
