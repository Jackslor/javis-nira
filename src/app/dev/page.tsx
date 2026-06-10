import Link from 'next/link'

import {
  enterDevPortalAsAdmin,
  enterDevPortalAsBrand,
  enterDevPortalAsCreator,
  enterDevPortalAsMember,
} from '@/actions/dev-auth'
import { isDevBypassEnabled } from '@/lib/dev/bypass'

const DevPortalPage = () => {
  if (!isDevBypassEnabled()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-6 dark:bg-zinc-950">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold">Dev bypass is off</h1>
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            Add <code className="rounded bg-zinc-200 px-1 dark:bg-zinc-800">DEV_BYPASS_AUTH=true</code>{' '}
            to <code className="rounded bg-zinc-200 px-1 dark:bg-zinc-800">.env.local</code> and
            restart the dev server.
          </p>
          <Link href="/" className="mt-6 inline-block text-sm font-semibold underline">
            Back to home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-amber-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="w-full max-w-md rounded-xl border border-amber-300 bg-white p-8 shadow-sm dark:border-amber-800 dark:bg-zinc-900">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
          Dev mode — no sign-up
        </p>
        <h1 className="mt-2 text-2xl font-bold">Enter a test portal</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Skips Supabase auth. Campaign data is stored in memory only.
        </p>

        <div className="mt-8 space-y-3">
          <form action={enterDevPortalAsBrand}>
            <button
              type="submit"
              className="w-full rounded-lg bg-zinc-900 py-3 text-sm font-semibold text-white dark:bg-zinc-50 dark:text-zinc-900"
            >
              Enter as Brand
            </button>
          </form>
          <form action={enterDevPortalAsCreator}>
            <button
              type="submit"
              className="w-full rounded-lg border border-zinc-300 py-3 text-sm font-semibold dark:border-zinc-700"
            >
              Enter as Creator
            </button>
          </form>
          <form action={enterDevPortalAsMember}>
            <button
              type="submit"
              className="w-full rounded-lg border border-zinc-300 py-3 text-sm font-semibold dark:border-zinc-700"
            >
              Enter as Member
            </button>
          </form>
          <form action={enterDevPortalAsAdmin}>
            <button
              type="submit"
              className="w-full rounded-lg border border-amber-400 bg-amber-100 py-3 text-sm font-semibold text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100"
            >
              Enter as Admin
            </button>
          </form>
        </div>

        <Link
          href="/"
          className="mt-8 block text-center text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
        >
          ← Back to landing
        </Link>
      </div>
    </div>
  )
}

export default DevPortalPage
