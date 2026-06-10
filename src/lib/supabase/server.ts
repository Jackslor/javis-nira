import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

type SupabaseEnv = {
  url: string
  anonKey: string
}

/**
 * Reads public Supabase env vars (safe for server + anon client).
 * @throws When URL or anon key is missing (misconfigured deploy / .env.local).
 */
const getSupabaseEnv = (): SupabaseEnv => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Add them to .env.local.',
    )
  }

  return { url, anonKey }
}

/**
 * Supabase client for Server Components, Server Actions, and Route Handlers.
 * Uses cookie-based sessions via @supabase/ssr (no localStorage).
 *
 * @see docs/api.md
 */
export const createClient = async () => {
  const { url, anonKey } = getSupabaseEnv()
  const cookieStore = await cookies()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // setAll from a Server Component can throw when middleware handles refresh.
        }
      },
    },
  })
}
