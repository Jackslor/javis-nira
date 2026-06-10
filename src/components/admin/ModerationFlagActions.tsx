'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { updateModerationFlag } from '@/actions/admin'

type ModerationFlagActionsProps = {
  flagId: string
  status: 'open' | 'resolved' | 'dismissed'
}

const ModerationFlagActions = ({ flagId, status }: ModerationFlagActionsProps) => {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const updateStatus = (next: 'resolved' | 'dismissed') => {
    startTransition(async () => {
      await updateModerationFlag(flagId, { status: next })
      router.refresh()
    })
  }

  if (status !== 'open') {
    return null
  }

  return (
    <div className="mt-3 flex gap-2">
      <button
        type="button"
        disabled={isPending}
        onClick={() => updateStatus('resolved')}
        className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
        aria-label="Resolve flag"
      >
        Resolve
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => updateStatus('dismissed')}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-60 dark:border-zinc-600"
        aria-label="Dismiss flag"
      >
        Dismiss
      </button>
    </div>
  )
}

export default ModerationFlagActions
