'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import {
  reviewApplication,
  updateApplicationRewardStatus,
  type ApplicationPayload,
  type RewardStatus,
} from '@/actions/applications'

type ApplicationReviewProps = {
  applications: ApplicationPayload[]
}

const statusStyles: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  accepted: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
}

const ApplicationReview = ({ applications }: ApplicationReviewProps) => {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const runReview = (applicationId: string, status: 'accepted' | 'rejected') => {
    setError(null)
    startTransition(async () => {
      const result = await reviewApplication(applicationId, { status })

      if (result.error) {
        setError(result.error)
        return
      }

      router.refresh()
    })
  }

  const runRewardUpdate = (applicationId: string, rewardStatus: RewardStatus) => {
    setError(null)
    startTransition(async () => {
      const result = await updateApplicationRewardStatus(applicationId, {
        rewardStatus,
      })

      if (result.error) {
        setError(result.error)
        return
      }

      router.refresh()
    })
  }

  if (applications.length === 0) {
    return (
      <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
        No creator applications yet.
      </p>
    )
  }

  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold">Creator applications</h2>
      {error ? (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <ul className="mt-4 space-y-4">
        {applications.map((application) => (
          <li
            key={application.id}
            className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {application.creatorName ?? 'Creator'}
              </p>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyles[application.status] ?? ''}`}
              >
                {application.status}
              </span>
            </div>
            {application.pitch ? (
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {application.pitch}
              </p>
            ) : null}
            {application.submissionUrl ? (
              <p className="mt-2 text-sm">
                <span className="text-zinc-500">Submission: </span>
                <a
                  href={application.submissionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-zinc-900 underline dark:text-zinc-50"
                >
                  View deliverable
                </a>
              </p>
            ) : null}
            {application.status === 'pending' ? (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => runReview(application.id, 'accepted')}
                  className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-600 disabled:opacity-60"
                  aria-label="Accept application"
                >
                  Accept
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => runReview(application.id, 'rejected')}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-600 dark:hover:bg-zinc-800"
                  aria-label="Reject application"
                >
                  Reject
                </button>
              </div>
            ) : null}
            {application.status === 'accepted' && application.rewardStatus ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-zinc-500">
                  Reward: {application.rewardStatus}
                </span>
                {application.rewardStatus === 'pending' ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => runRewardUpdate(application.id, 'approved')}
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
                    aria-label="Approve reward"
                  >
                    Approve reward
                  </button>
                ) : null}
                {application.rewardStatus === 'approved' ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => runRewardUpdate(application.id, 'paid')}
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
                    aria-label="Mark reward as paid"
                  >
                    Mark paid
                  </button>
                ) : null}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default ApplicationReview
