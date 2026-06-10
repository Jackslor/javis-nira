'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

const DealSearchForm = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const defaultKeyword = searchParams.get('q') ?? ''

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const keyword = String(formData.get('keyword') ?? '').trim()

    startTransition(() => {
      const params = new URLSearchParams()

      if (keyword) {
        params.set('q', keyword)
      }

      const query = params.toString()
      router.push(query ? `/member/deals?${query}` : '/member/deals')
    })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex gap-2">
      <label htmlFor="deal-keyword" className="sr-only">
        Search deals
      </label>
      <input
        id="deal-keyword"
        name="keyword"
        type="search"
        defaultValue={defaultKeyword}
        placeholder="Search deals…"
        className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
      />
      <button
        type="submit"
        disabled={isPending}
        className="shrink-0 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
        aria-label="Search deals"
      >
        {isPending ? '…' : 'Search'}
      </button>
    </form>
  )
}

export default DealSearchForm
