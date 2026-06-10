import { NextResponse } from 'next/server'

import { createClient } from '@/lib/supabase/server'

type ProfileRole = 'brand' | 'creator' | 'end_user' | 'admin'

const getOnboardingPath = (role: ProfileRole): string => {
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

const getDashboardPath = (role: ProfileRole): string => {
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

export const GET = async (request: Request) => {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (!code) {
    return NextResponse.redirect(`${origin}/login`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[auth/callback]', error.message)
    return NextResponse.redirect(`${origin}/login`)
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(`${origin}/login`)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, onboarding_completed_at')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile) {
    return NextResponse.redirect(`${origin}/login`)
  }

  const role = profile.role as ProfileRole
  const destination = profile.onboarding_completed_at
    ? getDashboardPath(role)
    : getOnboardingPath(role)

  return NextResponse.redirect(`${origin}${destination}`)
}
