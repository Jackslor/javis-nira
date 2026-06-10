'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { createCampaign } from '@/actions/campaigns'

const toDatetimeLocal = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const defaultStart = toDatetimeLocal(new Date())
const defaultEnd = toDatetimeLocal(
  new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
)

const NewCampaignPage = () => {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)
    const rewardAmountRaw = String(formData.get('rewardAmount') ?? '').trim()

    startTransition(async () => {
      const result = await createCampaign({
        name: String(formData.get('name') ?? ''),
        description: String(formData.get('description') ?? ''),
        objective: String(formData.get('objective') ?? '').trim() || undefined,
        contentTypeRequired: String(
          formData.get('contentTypeRequired') ?? 'post',
        ) as 'video' | 'post' | 'story' | 'reel',
        rewardType: String(formData.get('rewardType') ?? 'cash') as
          | 'cash'
          | 'product'
          | 'voucher',
        rewardAmount: rewardAmountRaw ? Number(rewardAmountRaw) : undefined,
        rewardDescription:
          String(formData.get('rewardDescription') ?? '').trim() || undefined,
        startsAt: new Date(String(formData.get('startsAt'))).toISOString(),
        endsAt: new Date(String(formData.get('endsAt'))).toISOString(),
        maxCreators: Number(formData.get('maxCreators') ?? 1),
      })

      if (result.error || !result.data) {
        setError(result.error ?? 'Something went wrong')
        return
      }

      router.push(`/brand/campaigns/${result.data.id}`)
    })
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-lg">
        <Link
          href="/brand/campaigns"
          className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
        >
          ← Campaigns
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">New campaign</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Save as draft — publish when deal details are ready.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
        >
          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div>
            <label htmlFor="name" className="block text-sm font-medium">
              Campaign name
            </label>
            <input
              id="name"
              name="name"
              required
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium">
              Brief
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              required
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label htmlFor="objective" className="block text-sm font-medium">
              Objective <span className="text-zinc-400">(optional)</span>
            </label>
            <input
              id="objective"
              name="objective"
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contentTypeRequired" className="block text-sm font-medium">
                Content type
              </label>
              <select
                id="contentTypeRequired"
                name="contentTypeRequired"
                disabled={isPending}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
                defaultValue="post"
              >
                <option value="video">Video</option>
                <option value="post">Post</option>
                <option value="story">Story</option>
                <option value="reel">Reel</option>
              </select>
            </div>
            <div>
              <label htmlFor="maxCreators" className="block text-sm font-medium">
                Max creators
              </label>
              <input
                id="maxCreators"
                name="maxCreators"
                type="number"
                min={1}
                defaultValue={5}
                required
                disabled={isPending}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rewardType" className="block text-sm font-medium">
                Reward type
              </label>
              <select
                id="rewardType"
                name="rewardType"
                disabled={isPending}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
                defaultValue="cash"
              >
                <option value="cash">Cash</option>
                <option value="product">Product</option>
                <option value="voucher">Voucher</option>
              </select>
            </div>
            <div>
              <label htmlFor="rewardAmount" className="block text-sm font-medium">
                Amount <span className="text-zinc-400">(cash)</span>
              </label>
              <input
                id="rewardAmount"
                name="rewardAmount"
                type="number"
                min={0}
                step="0.01"
                disabled={isPending}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rewardDescription" className="block text-sm font-medium">
              Reward details <span className="text-zinc-400">(optional)</span>
            </label>
            <input
              id="rewardDescription"
              name="rewardDescription"
              disabled={isPending}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="startsAt" className="block text-sm font-medium">
                Starts
              </label>
              <input
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                required
                defaultValue={defaultStart}
                disabled={isPending}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label htmlFor="endsAt" className="block text-sm font-medium">
                Ends
              </label>
              <input
                id="endsAt"
                name="endsAt"
                type="datetime-local"
                required
                defaultValue={defaultEnd}
                disabled={isPending}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
          >
            {isPending ? 'Saving draft…' : 'Save draft'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default NewCampaignPage
