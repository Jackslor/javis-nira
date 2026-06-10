'use server'

import { getSession } from '@/actions/auth'
import { isDevBypassEnabled } from '@/lib/dev/bypass'
import { createClient } from '@/lib/supabase/server'
import { creatorSearchSchema, type CreatorSearchInput } from '@/lib/validations/notification'

export type CreatorSearchResult = {
  id: string
  profileId: string
  fullName: string | null
  contentCategory: string
  bio: string | null
  socialHandles: Record<string, string> | null
}

type ActionError = { data: null; error: string }
type ActionSuccess<T> = { data: T; error: null }

const fail = (message: string): ActionError => ({ data: null, error: message })

const mockCreators: CreatorSearchResult[] = [
  {
    id: '00000000-0000-0000-0000-000000000020',
    profileId: '00000000-0000-0000-0000-000000000001',
    fullName: 'Dev creator',
    contentCategory: 'Lifestyle',
    bio: 'Mock creator for local testing.',
    socialHandles: { instagram: '@devcreator' },
  },
  {
    id: '00000000-0000-0000-0000-000000000021',
    profileId: '00000000-0000-0000-0000-000000000021',
    fullName: 'Alex Beauty',
    contentCategory: 'Beauty',
    bio: 'Beauty and skincare content creator.',
    socialHandles: { instagram: '@alexbeauty' },
  },
  {
    id: '00000000-0000-0000-0000-000000000022',
    profileId: '00000000-0000-0000-0000-000000000022',
    fullName: 'Tech Tom',
    contentCategory: 'Tech',
    bio: 'Gadget reviews and tutorials.',
    socialHandles: { youtube: '@techtom' },
  },
]

export const searchCreators = async (
  filters?: CreatorSearchInput,
): Promise<ActionSuccess<CreatorSearchResult[]> | ActionError> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  if (session.data.profile.role !== 'brand') {
    return fail('You do not have access to this area')
  }

  const parsed = creatorSearchSchema.safeParse(filters ?? {})

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid filters')
  }

  const category = parsed.data.category?.trim().toLowerCase()
  const keyword = parsed.data.keyword?.trim().toLowerCase()

  if (isDevBypassEnabled()) {
    let results = [...mockCreators]

    if (category) {
      results = results.filter((c) => c.contentCategory.toLowerCase() === category)
    }

    if (keyword) {
      results = results.filter(
        (c) =>
          (c.fullName?.toLowerCase().includes(keyword) ?? false) ||
          c.contentCategory.toLowerCase().includes(keyword) ||
          (c.bio?.toLowerCase().includes(keyword) ?? false),
      )
    }

    return { data: results, error: null }
  }

  const supabase = await createClient()
  let query = supabase
    .from('creators')
    .select(
      `
      id,
      profile_id,
      bio,
      content_category,
      social_handles,
      profiles!inner ( full_name )
    `,
    )
    .limit(50)

  if (category) {
    query = query.ilike('content_category', category)
  }

  if (keyword) {
    query = query.or(
      `bio.ilike.%${keyword}%,content_category.ilike.%${keyword}%`,
    )
  }

  const { data, error } = await query

  if (error) {
    console.error('[searchCreators]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const results: CreatorSearchResult[] = (data ?? []).map((row) => {
    const profile = row.profiles as { full_name: string | null } | { full_name: string | null }[]
    const fullName = Array.isArray(profile) ? profile[0]?.full_name : profile.full_name

    return {
      id: row.id,
      profileId: row.profile_id,
      fullName: fullName ?? null,
      contentCategory: row.content_category,
      bio: row.bio,
      socialHandles: row.social_handles as Record<string, string> | null,
    }
  })

  return { data: results, error: null }
}
