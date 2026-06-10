'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { submitDeliverable } from '@/actions/applications'

type SubmitDeliverableFormProps = {
  campaignId: string
}

const SubmitDeliverableForm = ({ campaignId }: SubmitDeliverableFormProps) => {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)

    startTransition(async () => {
      const result = await submitDeliverable(campaignId, {
        submissionUrl: String(formData.get('submissionUrl') ?? '').trim(),
      })

      if (result.error) {
        setError(result.error)
        return
      }

      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <div>
        <label
          htmlFor="submissionUrl"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          Deliverable URL
        </label>
        <input
          id="submissionUrl"
          name="submissionUrl"
          type="url"
          required
          placeholder="https://instagram.com/p/…"
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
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
        className="inline-flex h-9 items-center justify-center rounded-lg bg-zinc-900 px-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
        aria-label={isPending ? 'Submitting deliverable' : 'Submit deliverable'}
      >
        {isPending ? 'Submitting…' : 'Submit deliverable'}
      </button>
    </form>
  )
}

export default SubmitDeliverableForm
