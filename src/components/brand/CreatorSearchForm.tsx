'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

const CATEGORIES = ['Beauty', 'Lifestyle', 'Tech'] as const

const CreatorSearchForm = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const category = String(formData.get('category') ?? '').trim()
    const keyword = String(formData.get('keyword') ?? '').trim()

    startTransition(() => {
      const params = new URLSearchParams()

      if (category) {
        params.set('category', category)
      }

      if (keyword) {
        params.set('q', keyword)
      }

      const query = params.toString()
      router.push(query ? `/brand/creators?${query}` : '/brand/creators')
    })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-3 sm:grid-cols-3">
      <div>
        <label htmlFor="category" className="sr-only">
          Category
        </label>
        <select
          id="category"
          name="category"
          defaultValue={searchParams.get('category') ?? ''}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2 flex gap-2">
        <label htmlFor="creator-keyword" className="sr-only">
          Search creators
        </label>
        <input
          id="creator-keyword"
          name="keyword"
          type="search"
          defaultValue={searchParams.get('q') ?? ''}
          placeholder="Search by name, bio, or category…"
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />
        <button
          type="submit"
          disabled={isPending}
          className="shrink-0 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
          aria-label="Search creators"
        >
          Search
        </button>
      </div>
    </form>
  )
}

export default CreatorSearchForm
