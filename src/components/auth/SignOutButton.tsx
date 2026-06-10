'use client'

import { useTransition } from 'react'

import { signOut } from '@/actions/auth'

const SignOutButton = () => {
  const [isPending, startTransition] = useTransition()

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await signOut()
        })
      }}
      className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-50"
      aria-label={isPending ? 'Signing out' : 'Sign out'}
    >
      {isPending ? 'Signing out…' : 'Sign out'}
    </button>
  )
}

export default SignOutButton
