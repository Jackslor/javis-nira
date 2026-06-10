import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getProfile } from '@/actions/profile'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const MemberProfilePage = async () => {
  const profileResult = await getProfile()

  if (profileResult.error === 'You must be signed in') {
    redirect('/login')
  }

  if (profileResult.error || !profileResult.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {profileResult.error ?? 'Something went wrong'}
        </p>
      </div>
    )
  }

  const { profile, endUser } = profileResult.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/member/dashboard"
              className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
            >
              ← Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Profile</h1>
          </div>
          <SignOutButton />
        </div>

        <dl className="mt-8 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <dt className="text-sm text-zinc-500">Name</dt>
            <dd className="mt-1 font-medium">{profile.fullName ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-sm text-zinc-500">Email</dt>
            <dd className="mt-1">{profile.email}</dd>
          </div>
          {endUser?.location ? (
            <div>
              <dt className="text-sm text-zinc-500">Location</dt>
              <dd className="mt-1">{endUser.location}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-sm text-zinc-500">Points balance</dt>
            <dd className="mt-1 text-3xl font-bold">{endUser?.pointsBalance ?? 0}</dd>
          </div>
        </dl>

        <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          <p className="font-medium text-zinc-900 dark:text-zinc-50">How to earn points</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li>Sign up — 50 points</li>
            <li>Save a deal — 10 points (once per deal)</li>
            <li>View a deal — 5 points (once per deal)</li>
          </ul>
          <p className="mt-3 text-xs">Points cannot be redeemed in the MVP.</p>
        </div>
      </div>
    </div>
  )
}

export default MemberProfilePage
