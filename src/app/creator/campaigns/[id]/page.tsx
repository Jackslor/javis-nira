import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { getCreatorCampaign, listMyApplications } from '@/actions/applications'
import ApplyCampaignForm from '@/components/creator/ApplyCampaignForm'
import SubmitDeliverableForm from '@/components/creator/SubmitDeliverableForm'

export const dynamic = 'force-dynamic'

type CreatorCampaignPageProps = {
  params: Promise<{ id: string }>
}

const CreatorCampaignPage = async ({ params }: CreatorCampaignPageProps) => {
  const { id } = await params
  const [campaignResult, myAppsResult] = await Promise.all([
    getCreatorCampaign(id),
    listMyApplications(),
  ])

  if (campaignResult.error === 'You must be signed in') {
    redirect('/login')
  }

  if (campaignResult.error === 'Campaign not found') {
    notFound()
  }

  if (campaignResult.error || !campaignResult.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {campaignResult.error ?? 'Campaign not found'}
        </p>
      </div>
    )
  }

  const campaign = campaignResult.data
  const myApplication =
    myAppsResult.data?.find((app) => app.campaignId === id) ?? null

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/creator/feed"
          className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
        >
          ← Campaign feed
        </Link>

        <p className="mt-4 text-sm font-medium text-zinc-500">{campaign.brandName}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{campaign.name}</h1>

        <dl className="mt-8 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <dt className="text-sm text-zinc-500">Brief</dt>
            <dd className="mt-1 whitespace-pre-wrap">{campaign.description}</dd>
          </div>
          {campaign.objective ? (
            <div>
              <dt className="text-sm text-zinc-500">Objective</dt>
              <dd className="mt-1">{campaign.objective}</dd>
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-zinc-500">Reward</dt>
              <dd className="mt-1 capitalize">
                {campaign.rewardType}
                {campaign.rewardAmount != null ? ` — $${campaign.rewardAmount}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-500">Content type</dt>
              <dd className="mt-1 capitalize">{campaign.contentTypeRequired}</dd>
            </div>
          </div>
          <div>
            <dt className="text-sm text-zinc-500">Deadline</dt>
            <dd className="mt-1 text-sm">
              Ends {new Date(campaign.endsAt).toLocaleString()}
            </dd>
          </div>
        </dl>

        {myApplication ? (
          <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-semibold">Your application</h2>
            <p className="mt-2 text-sm capitalize text-zinc-600 dark:text-zinc-400">
              Status: <span className="font-medium text-zinc-900 dark:text-zinc-50">{myApplication.status}</span>
            </p>
            {myApplication.pitch ? (
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Pitch: {myApplication.pitch}
              </p>
            ) : null}
            {myApplication.status === 'accepted' && !myApplication.submissionUrl ? (
              <>
                <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
                  Submit your deliverable when your content is live.
                </p>
                <SubmitDeliverableForm campaignId={id} />
              </>
            ) : null}
            {myApplication.submissionUrl ? (
              <p className="mt-4 text-sm">
                Submitted:{' '}
                <a
                  href={myApplication.submissionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium underline"
                >
                  View deliverable
                </a>
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-semibold">Apply to this campaign</h2>
            <ApplyCampaignForm campaignId={id} />
          </div>
        )}
      </div>
    </div>
  )
}

export default CreatorCampaignPage
