import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { listCampaignApplications } from '@/actions/applications'
import { getCampaign } from '@/actions/campaigns'
import ApplicationReview from '@/components/brand/ApplicationReview'
import CampaignActions from '@/app/brand/campaigns/[id]/CampaignActions'

export const dynamic = 'force-dynamic'

type CampaignDetailPageProps = {
  params: Promise<{ id: string }>
}

const CampaignDetailPage = async ({ params }: CampaignDetailPageProps) => {
  const { id } = await params
  const [result, applicationsResult] = await Promise.all([
    getCampaign(id),
    listCampaignApplications(id),
  ])

  if (result.error === 'You must be signed in') {
    redirect('/login')
  }

  if (result.error === 'Campaign not found') {
    notFound()
  }

  if (result.error || !result.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {result.error ?? 'Campaign not found'}
        </p>
      </div>
    )
  }

  const campaign = result.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/brand/campaigns"
          className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
        >
          ← Campaigns
        </Link>

        <div className="mt-4 flex items-start justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight">{campaign.name}</h1>
          <span className="shrink-0 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium capitalize dark:bg-zinc-800">
            {campaign.status}
          </span>
        </div>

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
              <dt className="text-sm text-zinc-500">Content type</dt>
              <dd className="mt-1 capitalize">{campaign.contentTypeRequired}</dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-500">Max creators</dt>
              <dd className="mt-1">{campaign.maxCreators}</dd>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-zinc-500">Reward</dt>
              <dd className="mt-1 capitalize">
                {campaign.rewardType}
                {campaign.rewardAmount != null
                  ? ` — $${campaign.rewardAmount}`
                  : ''}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-500">Schedule</dt>
              <dd className="mt-1 text-sm">
                {new Date(campaign.startsAt).toLocaleString()} –{' '}
                {new Date(campaign.endsAt).toLocaleString()}
              </dd>
            </div>
          </div>
          {campaign.dealTitle ? (
            <div>
              <dt className="text-sm text-zinc-500">Deal (member-facing)</dt>
              <dd className="mt-1 font-medium">{campaign.dealTitle}</dd>
              <dd className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {campaign.dealDescription}
              </dd>
            </div>
          ) : null}
        </dl>

        <CampaignActions campaign={campaign} />

        {campaign.status !== 'draft' && applicationsResult.data ? (
          <ApplicationReview applications={applicationsResult.data} />
        ) : null}
      </div>
    </div>
  )
}

export default CampaignDetailPage
