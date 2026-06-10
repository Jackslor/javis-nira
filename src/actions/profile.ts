'use server'

import { redirect } from 'next/navigation'

import { getSession, type ProfileRow } from '@/actions/auth'
import { awardPoints } from '@/actions/points'
import { getDevPortalRole, isDevBypassEnabled } from '@/lib/dev/bypass'
import { getMockProfilePayload } from '@/lib/dev/mock-store'
import { createClient } from '@/lib/supabase/server'
import {
  brandOnboardingSchema,
  creatorOnboardingSchema,
  endUserOnboardingSchema,
  updateProfileSchema,
  type BrandOnboardingInput,
  type CreatorOnboardingInput,
  type EndUserOnboardingInput,
  type UpdateProfileInput,
} from '@/lib/validations/profile'

export type ProfilePayload = {
  profile: {
    id: string
    role: ProfileRow['role']
    email: string
    fullName: string | null
    avatarUrl: string | null
    onboardingCompletedAt: string | null
  }
  brand?: {
    companyName: string
    industry: string | null
    website: string | null
  }
  creator?: {
    bio: string | null
    contentCategory: string
    socialHandles: Record<string, string> | null
  }
  endUser?: {
    location: string | null
    pointsBalance: number
  }
}

type ActionError = {
  data: null
  error: string
}

type ActionSuccess<T> = {
  data: T
  error: null
}

const unauthorized = (): ActionError => ({
  data: null,
  error: 'You must be signed in',
})

const fail = (message: string): ActionError => ({
  data: null,
  error: message,
})

const toProfileCore = (row: ProfileRow): ProfilePayload['profile'] => ({
  id: row.id,
  role: row.role,
  email: row.email,
  fullName: row.full_name,
  avatarUrl: row.avatar_url,
  onboardingCompletedAt: row.onboarding_completed_at,
})

const parseOrFail = <T>(
  schema: {
    safeParse: (
      input: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false; error: { issues: { message: string }[] } }
  },
  input: unknown,
): ActionSuccess<T> | ActionError => {
  const parsed = schema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  return { data: parsed.data, error: null }
}

const requireSession = async (): Promise<
  ActionSuccess<{ userId: string; profile: ProfileRow }> | ActionError
> => {
  const session = await getSession()

  if (session.error) {
    return fail(session.error)
  }

  if (!session.data) {
    return unauthorized()
  }

  return {
    data: {
      userId: session.data.user.id,
      profile: session.data.profile,
    },
    error: null,
  }
}

const ensureOnboardingIncomplete = (profile: ProfileRow): ActionError | null => {
  if (profile.onboarding_completed_at) {
    return fail('Profile already completed')
  }

  return null
}

export const getProfile = async (): Promise<
  ActionSuccess<ProfilePayload> | ActionError
> => {
  if (isDevBypassEnabled()) {
    const role = await getDevPortalRole()
    return { data: getMockProfilePayload(role), error: null }
  }

  const sessionResult = await requireSession()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId, profile } = sessionResult.data
  const supabase = await createClient()
  const payload: ProfilePayload = {
    profile: toProfileCore(profile),
  }

  if (profile.role === 'brand') {
    const { data, error } = await supabase
      .from('brands')
      .select('company_name, industry, website')
      .eq('profile_id', userId)
      .maybeSingle()

    if (error) {
      console.error('[getProfile] brands', error.message)
      return fail('Something went wrong. Please try again.')
    }

    if (data) {
      payload.brand = {
        companyName: data.company_name,
        industry: data.industry,
        website: data.website,
      }
    }
  }

  if (profile.role === 'creator') {
    const { data, error } = await supabase
      .from('creators')
      .select('bio, content_category, social_handles')
      .eq('profile_id', userId)
      .maybeSingle()

    if (error) {
      console.error('[getProfile] creators', error.message)
      return fail('Something went wrong. Please try again.')
    }

    if (data) {
      payload.creator = {
        bio: data.bio,
        contentCategory: data.content_category,
        socialHandles: data.social_handles as Record<string, string> | null,
      }
    }
  }

  if (profile.role === 'end_user') {
    const { data, error } = await supabase
      .from('end_user_profiles')
      .select('location, points_balance')
      .eq('profile_id', userId)
      .maybeSingle()

    if (error) {
      console.error('[getProfile] end_user_profiles', error.message)
      return fail('Something went wrong. Please try again.')
    }

    if (data) {
      payload.endUser = {
        location: data.location,
        pointsBalance: data.points_balance,
      }
    }
  }

  return { data: payload, error: null }
}

export const completeBrandOnboarding = async (
  input: BrandOnboardingInput,
): Promise<ActionError | void> => {
  const parsed = parseOrFail(brandOnboardingSchema, input)

  if (parsed.error !== null) {
    return parsed
  }

  const sessionResult = await requireSession()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId, profile } = sessionResult.data

  if (profile.role !== 'brand') {
    return fail('You do not have access to this area')
  }

  const incompleteError = ensureOnboardingIncomplete(profile)

  if (incompleteError) {
    return incompleteError
  }

  const supabase = await createClient()
  const { companyName, industry, website } = parsed.data

  const { data: existing } = await supabase
    .from('brands')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle()

  if (existing) {
    return fail('Profile already completed')
  }

  const { error: insertError } = await supabase.from('brands').insert({
    profile_id: userId,
    company_name: companyName,
    industry: industry ?? null,
    website: website && website.length > 0 ? website : null,
  })

  if (insertError) {
    console.error('[completeBrandOnboarding] insert', insertError.message)
    return fail('Something went wrong. Please try again.')
  }

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq('id', userId)

  if (updateError) {
    console.error('[completeBrandOnboarding] update', updateError.message)
    return fail('Something went wrong. Please try again.')
  }

  redirect('/brand/dashboard')
}

export const completeCreatorOnboarding = async (
  input: CreatorOnboardingInput,
): Promise<ActionError | void> => {
  const parsed = parseOrFail(creatorOnboardingSchema, input)

  if (parsed.error !== null) {
    return parsed
  }

  const sessionResult = await requireSession()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId, profile } = sessionResult.data

  if (profile.role !== 'creator') {
    return fail('You do not have access to this area')
  }

  const incompleteError = ensureOnboardingIncomplete(profile)

  if (incompleteError) {
    return incompleteError
  }

  const supabase = await createClient()
  const { bio, contentCategory, socialHandles } = parsed.data

  const { data: existing } = await supabase
    .from('creators')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle()

  if (existing) {
    return fail('Profile already completed')
  }

  const { error: insertError } = await supabase.from('creators').insert({
    profile_id: userId,
    bio: bio ?? null,
    content_category: contentCategory,
    social_handles: socialHandles ?? null,
  })

  if (insertError) {
    console.error('[completeCreatorOnboarding] insert', insertError.message)
    return fail('Something went wrong. Please try again.')
  }

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq('id', userId)

  if (updateError) {
    console.error('[completeCreatorOnboarding] update', updateError.message)
    return fail('Something went wrong. Please try again.')
  }

  redirect('/creator/dashboard')
}

export const completeEndUserOnboarding = async (
  input: EndUserOnboardingInput,
): Promise<ActionError | void> => {
  const parsed = parseOrFail(endUserOnboardingSchema, input)

  if (parsed.error !== null) {
    return parsed
  }

  const sessionResult = await requireSession()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId, profile } = sessionResult.data

  if (profile.role !== 'end_user') {
    return fail('You do not have access to this area')
  }

  const incompleteError = ensureOnboardingIncomplete(profile)

  if (incompleteError) {
    return incompleteError
  }

  const supabase = await createClient()
  const { fullName, location } = parsed.data

  const { data: existing } = await supabase
    .from('end_user_profiles')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle()

  if (existing) {
    return fail('Profile already completed')
  }

  const { error: insertError } = await supabase
    .from('end_user_profiles')
    .insert({
      profile_id: userId,
      location: location ?? null,
    })

  if (insertError) {
    console.error('[completeEndUserOnboarding] insert', insertError.message)
    return fail('Something went wrong. Please try again.')
  }

  const profileUpdate: {
    onboarding_completed_at: string
    full_name?: string
  } = {
    onboarding_completed_at: new Date().toISOString(),
  }

  if (fullName) {
    profileUpdate.full_name = fullName
  }

  const { error: updateError } = await supabase
    .from('profiles')
    .update(profileUpdate)
    .eq('id', userId)

  if (updateError) {
    console.error('[completeEndUserOnboarding] update', updateError.message)
    return fail('Something went wrong. Please try again.')
  }

  if (isDevBypassEnabled()) {
    await awardPoints('signup')
  } else {
    const pointsResult = await awardPoints('signup')

    if (pointsResult.error) {
      console.error('[completeEndUserOnboarding] signup points', pointsResult.error)
    }
  }

  redirect('/member/dashboard')
}

export const updateProfile = async (
  input: UpdateProfileInput,
): Promise<ActionSuccess<{ profile: ProfilePayload['profile'] }> | ActionError> => {
  const parsed = parseOrFail(updateProfileSchema, input)

  if (parsed.error !== null) {
    return parsed
  }

  const sessionResult = await requireSession()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId, profile } = sessionResult.data
  const { fullName, avatarUrl } = parsed.data

  if (fullName === undefined && avatarUrl === undefined) {
    return fail('No fields to update')
  }

  const updates: { full_name?: string; avatar_url?: string } = {}

  if (fullName !== undefined) {
    updates.full_name = fullName
  }

  if (avatarUrl !== undefined) {
    updates.avatar_url = avatarUrl
  }

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select(
      'id, role, email, full_name, avatar_url, onboarding_completed_at',
    )
    .single()

  if (error) {
    console.error('[updateProfile]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  return {
    data: { profile: toProfileCore(data as ProfileRow) },
    error: null,
  }
}
