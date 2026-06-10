import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { getDeal } from '@/actions/deals'
import SaveDealButton from '@/components/member/SaveDealButton'

export const dynamic = 'force-dynamic'

type DealDetailPageProps = {
  params: Promise<{ id: string }>
}

const DealDetailPage = async ({ params }: DealDetailPageProps) => {
  const { id } = await params
  const result = await getDeal(id)

  if (result.error === 'You must be signed in') {
    redirect('/login')
  }

  if (result.error === 'Deal not found') {
    notFound()
  }

  if (result.error || !result.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {result.error ?? 'Deal not found'}
        </p>
      </div>
    )
  }

  const deal = result.data
  const isExpired =
    deal.dealExpiresAt != null && new Date(deal.dealExpiresAt) < new Date()

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/member/deals"
          className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
        >
          ← Deals
        </Link>

        <p className="mt-4 text-sm font-medium text-zinc-500">{deal.brandName}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{deal.dealTitle}</h1>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <SaveDealButton campaignId={deal.id} isSaved={deal.isSaved ?? false} />
          {isExpired ? (
            <span className="text-sm font-medium text-red-600">Expired</span>
          ) : null}
        </div>

        <dl className="mt-8 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <dt className="text-sm text-zinc-500">About this deal</dt>
            <dd className="mt-1 whitespace-pre-wrap">{deal.dealDescription}</dd>
          </div>
          <div>
            <dt className="text-sm text-zinc-500">Campaign</dt>
            <dd className="mt-1">{deal.campaignName}</dd>
          </div>
          {deal.dealExpiresAt ? (
            <div>
              <dt className="text-sm text-zinc-500">Expires</dt>
              <dd className="mt-1">{new Date(deal.dealExpiresAt).toLocaleString()}</dd>
            </div>
          ) : null}
        </dl>

        {!isExpired ? (
          <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-semibold">Claim this deal</h2>
            {deal.claimType === 'promo_code' && deal.promoCode ? (
              <div className="mt-4">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Use this promo code at checkout:
                </p>
                <p
                  className="mt-2 inline-block rounded-lg bg-zinc-100 px-4 py-2 font-mono text-lg font-bold dark:bg-zinc-800"
                  aria-label={`Promo code ${deal.promoCode}`}
                >
                  {deal.promoCode}
                </p>
              </div>
            ) : null}
            {deal.claimType === 'external_link' && deal.claimUrl ? (
              <a
                href={deal.claimUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-6 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900"
                aria-label="Claim deal externally"
              >
                Claim deal
              </a>
            ) : null}
            <p className="mt-4 text-xs text-zinc-500">
              Viewing this deal earns +5 membership points (once per deal).
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default DealDetailPage
