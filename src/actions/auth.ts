'use server'

import type { User } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'

import { clearDevPortal } from '@/actions/dev-auth'
import { getDevPortalRole, isDevBypassEnabled } from '@/lib/dev/bypass'
import { getMockSession } from '@/lib/dev/mock-store'
import { createClient } from '@/lib/supabase/server'
import {
  signInSchema,
  signUpSchema,
  type SignInInput,
  type SignUpInput,
  type UserRole,
} from '@/lib/validations/auth'

export type ProfileRow = {
  id: string
  role: UserRole | 'admin'
  email: string
  full_name: string | null
  avatar_url: string | null
  onboarding_completed_at: string | null
}

export type SessionData = {
  user: User
  profile: ProfileRow
}

type ActionError = {
  data: null
  error: string
}

const validationError = (message: string): ActionError => ({
  data: null,
  error: message,
})

const mapAuthError = (message: string): string => {
  const lower = message.toLowerCase()

  if (lower.includes('invalid login credentials')) {
    return 'Invalid email or password'
  }

  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists'
  }

  if (lower.includes('password')) {
    return 'Password does not meet requirements'
  }

  return 'Something went wrong. Please try again.'
}

const getOnboardingPath = (role: UserRole | 'admin'): string => {
  switch (role) {
    case 'brand':
      return '/onboarding/brand'
    case 'creator':
      return '/onboarding/creator'
    case 'end_user':
      return '/onboarding/member'
    case 'admin':
      return '/admin/users'
    default: {
      const _exhaustive: never = role
      return _exhaustive
    }
  }
}

const getDashboardPath = (role: UserRole | 'admin'): string => {
  switch (role) {
    case 'brand':
      return '/brand/dashboard'
    case 'creator':
      return '/creator/dashboard'
    case 'end_user':
      return '/member/dashboard'
    case 'admin':
      return '/admin/users'
    default: {
      const _exhaustive: never = role
      return _exhaustive
    }
  }
}

const redirectForProfile = (profile: ProfileRow): never => {
  const destination = profile.onboarding_completed_at
    ? getDashboardPath(profile.role)
    : getOnboardingPath(profile.role)

  redirect(destination)
}

const fetchProfile = async (
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<{ profile: ProfileRow } | ActionError> => {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, role, email, full_name, avatar_url, onboarding_completed_at',
    )
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('[fetchProfile]', error.message)
    return validationError('Something went wrong. Please try again.')
  }

  if (!data) {
    return validationError('Profile not found. Please contact support.')
  }

  return { profile: data as ProfileRow }
}

export const signUp = async (
  input: SignUpInput,
): Promise<ActionError | void> => {
  const parsed = signUpSchema.safeParse(input)

  if (!parsed.success) {
    return validationError(
      parsed.error.issues[0]?.message ?? 'Invalid input',
    )
  }

  const { email, password, role, fullName } = parsed.data
  const supabase = await createClient()

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role,
        full_name: fullName ?? null,
      },
    },
  })

  if (error) {
    console.error('[signUp]', error.message)
    return validationError(mapAuthError(error.message))
  }

  if (data.user && !data.session) {
    return validationError('Check your email to confirm your account.')
  }

  redirect(getOnboardingPath(role))
}

export const signIn = async (
  input: SignInInput,
): Promise<ActionError | void> => {
  const parsed = signInSchema.safeParse(input)

  if (!parsed.success) {
    return validationError(
      parsed.error.issues[0]?.message ?? 'Invalid input',
    )
  }

  const { email, password } = parsed.data
  const supabase = await createClient()

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    })

  if (authError) {
    console.error('[signIn]', authError.message)
    return validationError(mapAuthError(authError.message))
  }

  const user = authData.user

  if (!user) {
    return validationError('Something went wrong. Please try again.')
  }

  const profileResult = await fetchProfile(supabase, user.id)

  if ('error' in profileResult) {
    return profileResult
  }

  redirectForProfile(profileResult.profile)
}

export const signOut = async (): Promise<ActionError | void> => {
  if (isDevBypassEnabled()) {
    await clearDevPortal()
    return
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signOut()

  if (error) {
    console.error('[signOut]', error.message)
    return validationError('Something went wrong. Please try again.')
  }

  redirect('/')
}

export const getSession = async (): Promise<{
  data: SessionData | null
  error: string | null
}> => {
  if (isDevBypassEnabled()) {
    const role = await getDevPortalRole()
    return { data: getMockSession(role), error: null }
  }

  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError) {
    console.error('[getSession]', userError.message)
    return { data: null, error: 'Something went wrong. Please try again.' }
  }

  if (!user) {
    return { data: null, error: null }
  }

  const profileResult = await fetchProfile(supabase, user.id)

  if ('error' in profileResult) {
    return { data: null, error: profileResult.error }
  }

  return {
    data: { user, profile: profileResult.profile },
    error: null,
  }
}
