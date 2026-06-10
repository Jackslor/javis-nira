'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import {
  completeCampaign,
  publishCampaign,
  unpublishCampaign,
  type CampaignPayload,
} from '@/actions/campaigns'

type CampaignActionsProps = {
  campaign: CampaignPayload
}

const CampaignActions = ({ campaign }: CampaignActionsProps) => {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handlePublish = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)
    const claimType = String(formData.get('claimType')) as
      | 'promo_code'
      | 'external_link'
    const dealExpiresRaw = String(formData.get('dealExpiresAt') ?? '').trim()

    startTransition(async () => {
      const result = await publishCampaign(campaign.id, {
        dealTitle: String(formData.get('dealTitle') ?? ''),
        dealDescription: String(formData.get('dealDescription') ?? ''),
        claimType,
        promoCode: String(formData.get('promoCode') ?? '').trim() || undefined,
        claimUrl: String(formData.get('claimUrl') ?? '').trim() || undefined,
        dealExpiresAt: dealExpiresRaw
          ? new Date(dealExpiresRaw).toISOString()
          : undefined,
      })

      if (result.error) {
        setError(result.error)
        return
      }

      router.refresh()
    })
  }

  const runAction = (action: () => Promise<{ error: string | null }>) => {
    setError(null)
    startTransition(async () => {
      const result = await action()
      if (result.error) {
        setError(result.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <div className="mt-8 space-y-6">
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      {campaign.status === 'draft' ? (
        <form
          onSubmit={handlePublish}
          className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <h2 className="text-lg font-semibold">Publish campaign</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Deal details are shown to members when the campaign is active.
          </p>

          <div>
            <label htmlFor="dealTitle" className="block text-sm font-medium">
              Deal title
            </label>
            <input
              id="dealTitle"
              name="dealTitle"
              required
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label htmlFor="dealDescription" className="block text-sm font-medium">
              Deal description
            </label>
            <textarea
              id="dealDescription"
              name="dealDescription"
              rows={3}
              required
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label htmlFor="claimType" className="block text-sm font-medium">
              How to claim
            </label>
            <select
              id="claimType"
              name="claimType"
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
              defaultValue="promo_code"
            >
              <option value="promo_code">Promo code</option>
              <option value="external_link">External link</option>
            </select>
          </div>

          <div>
            <label htmlFor="promoCode" className="block text-sm font-medium">
              Promo code
            </label>
            <input
              id="promoCode"
              name="promoCode"
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label htmlFor="claimUrl" className="block text-sm font-medium">
              Claim URL
            </label>
            <input
              id="claimUrl"
              name="claimUrl"
              type="url"
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
              placeholder="https://"
            />
          </div>

          <div>
            <label htmlFor="dealExpiresAt" className="block text-sm font-medium">
              Deal expires <span className="text-zinc-400">(optional)</span>
            </label>
            <input
              id="dealExpiresAt"
              name="dealExpiresAt"
              type="datetime-local"
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
          >
            {isPending ? 'Publishing…' : 'Publish campaign'}
          </button>
        </form>
      ) : null}

      {campaign.status === 'active' ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={() => runAction(() => unpublishCampaign(campaign.id))}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold disabled:opacity-60 dark:border-zinc-700"
          >
            Unpublish
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => runAction(() => completeCampaign(campaign.id))}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
          >
            Mark completed
          </button>
        </div>
      ) : null}
    </div>
  )
}

export default CampaignActions
