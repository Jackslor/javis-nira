'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { createModerationFlag } from '@/actions/admin'

const CreateModerationFlagForm = () => {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)

    startTransition(async () => {
      const result = await createModerationFlag({
        targetType: String(formData.get('targetType')) as
          | 'campaign'
          | 'profile'
          | 'application',
        targetId: String(formData.get('targetId') ?? ''),
        reason: String(formData.get('reason') ?? ''),
        notes: String(formData.get('notes') ?? '').trim() || undefined,
      })

      if (result.error) {
        setError(result.error)
        return
      }

      event.currentTarget.reset()
      router.refresh()
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="text-lg font-semibold">Flag content for review</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="targetType" className="block text-sm font-medium">
            Target type
          </label>
          <select
            id="targetType"
            name="targetType"
            required
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          >
            <option value="campaign">Campaign</option>
            <option value="profile">Profile</option>
            <option value="application">Application</option>
          </select>
        </div>
        <div>
          <label htmlFor="targetId" className="block text-sm font-medium">
            Target ID (UUID)
          </label>
          <input
            id="targetId"
            name="targetId"
            type="text"
            required
            placeholder="00000000-0000-0000-0000-000000000101"
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>
      </div>
      <div>
        <label htmlFor="reason" className="block text-sm font-medium">
          Reason
        </label>
        <input
          id="reason"
          name="reason"
          type="text"
          required
          maxLength={500}
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div>
        <label htmlFor="notes" className="block text-sm font-medium">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={2000}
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
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
        aria-label="Create moderation flag"
      >
        {isPending ? 'Submitting…' : 'Create flag'}
      </button>
    </form>
  )
}

export default CreateModerationFlagForm
