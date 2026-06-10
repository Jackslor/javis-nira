'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { applyToCampaign } from '@/actions/applications'

type ApplyCampaignFormProps = {
  campaignId: string
}

const ApplyCampaignForm = ({ campaignId }: ApplyCampaignFormProps) => {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)
    const pitch = String(formData.get('pitch') ?? '').trim()

    startTransition(async () => {
      const result = await applyToCampaign(campaignId, {
        pitch: pitch || undefined,
      })

      if (result.error) {
        setError(result.error)
        return
      }

      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="pitch" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Pitch (optional, max 300 characters)
        </label>
        <textarea
          id="pitch"
          name="pitch"
          rows={3}
          maxLength={300}
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          placeholder="Why you're a great fit for this campaign…"
        />
      </div>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
        aria-label={isPending ? 'Submitting application' : 'Apply to campaign'}
      >
        {isPending ? 'Applying…' : 'Apply to campaign'}
      </button>
    </form>
  )
}

export default ApplyCampaignForm
