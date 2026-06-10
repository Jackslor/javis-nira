'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { saveDeal, unsaveDeal } from '@/actions/deals'

type SaveDealButtonProps = {
  campaignId: string
  isSaved: boolean
}

const SaveDealButton = ({ campaignId, isSaved }: SaveDealButtonProps) => {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(isSaved)
  const [isPending, startTransition] = useTransition()

  const toggleSave = () => {
    setError(null)
    startTransition(async () => {
      const result = saved
        ? await unsaveDeal(campaignId)
        : await saveDeal(campaignId)

      if (result.error) {
        setError(result.error)
        return
      }

      setSaved(!saved)
      router.refresh()
    })
  }

  return (
    <div>
      <button
        type="button"
        disabled={isPending}
        onClick={toggleSave}
        className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        aria-label={saved ? 'Remove saved deal' : 'Save deal for later'}
      >
        {isPending ? 'Saving…' : saved ? 'Saved' : 'Save deal'}
      </button>
      {error ? (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export default SaveDealButton
