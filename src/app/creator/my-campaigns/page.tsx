import Link from 'next/link'
import { redirect } from 'next/navigation'

import { listMyApplications } from '@/actions/applications'
import SubmitDeliverableForm from '@/components/creator/SubmitDeliverableForm'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const statusStyles: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  accepted: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
}

const CreatorMyCampaignsPage = async () => {
  const result = await listMyApplications()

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

  const applications = result.data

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
            <h1 className="mt-2 text-3xl font-bold tracking-tight">My campaigns</h1>
          </div>
          <SignOutButton />
        </div>

        {applications.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="text-zinc-500 dark:text-zinc-400">
              You haven&apos;t applied to any campaigns yet.
            </p>
            <Link
              href="/creator/feed"
              className="mt-4 inline-flex text-sm font-semibold underline"
            >
              Browse campaign feed
            </Link>
          </div>
        ) : (
          <ul className="mt-10 space-y-4">
            {applications.map((application) => (
              <li
                key={application.id}
                className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-zinc-500">{application.campaign.brandName}</p>
                    <Link
                      href={`/creator/campaigns/${application.campaignId}`}
                      className="text-lg font-semibold hover:underline"
                    >
                      {application.campaign.name}
                    </Link>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyles[application.status] ?? ''}`}
                  >
                    {application.status}
                  </span>
                </div>
                {application.rewardStatus ? (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    Reward status: {application.rewardStatus}
                  </p>
                ) : null}
                {application.status === 'accepted' && !application.submissionUrl ? (
                  <SubmitDeliverableForm campaignId={application.campaignId} />
                ) : null}
                {application.submissionUrl ? (
                  <p className="mt-2 text-sm">
                    <a
                      href={application.submissionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium underline"
                    >
                      View submission
                    </a>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default CreatorMyCampaignsPage
