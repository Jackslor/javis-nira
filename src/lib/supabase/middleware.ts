import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { isDevBypassEnabled } from '@/lib/dev/bypass'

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

const copyCookies = (from: NextResponse, to: NextResponse): void => {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie.name, cookie.value)
  })
}

const redirectWithCookies = (
  request: NextRequest,
  baseResponse: NextResponse,
  pathname: string,
): NextResponse => {
  const redirectResponse = NextResponse.redirect(new URL(pathname, request.url))
  copyCookies(baseResponse, redirectResponse)
  return redirectResponse
}

const loginRedirect = (
  request: NextRequest,
  baseResponse: NextResponse,
): NextResponse => {
  const loginUrl = new URL('/login', request.url)
  loginUrl.searchParams.set('redirectTo', request.nextUrl.pathname)
  const redirectResponse = NextResponse.redirect(loginUrl)
  copyCookies(baseResponse, redirectResponse)
  return redirectResponse
}

/**
 * Refreshes the Supabase session and enforces portal / onboarding route guards.
 * @see docs/api.md — Middleware
 */
export const updateSession = async (
  request: NextRequest,
): Promise<NextResponse> => {
  if (isDevBypassEnabled()) {
    return NextResponse.next({ request })
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    return NextResponse.next({ request })
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const isOnboardingRoute = pathname.startsWith('/onboarding')

  if (!user) {
    return loginRedirect(request, response)
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, onboarding_completed_at')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError || !profile) {
    console.error('[middleware] profile', profileError?.message ?? 'missing')
    return loginRedirect(request, response)
  }

  const role = profile.role as ProfileRole
  const onboardingComplete = Boolean(profile.onboarding_completed_at)

  if (!onboardingComplete && !isOnboardingRoute) {
    return redirectWithCookies(
      request,
      response,
      getOnboardingPath(role),
    )
  }

  if (onboardingComplete && isOnboardingRoute) {
    return redirectWithCookies(request, response, getDashboardPath(role))
  }

  if (pathname.startsWith('/brand') && role !== 'brand') {
    return redirectWithCookies(request, response, getDashboardPath(role))
  }

  if (pathname.startsWith('/creator') && role !== 'creator') {
    return redirectWithCookies(request, response, getDashboardPath(role))
  }

  if (pathname.startsWith('/member') && role !== 'end_user') {
    return redirectWithCookies(request, response, getDashboardPath(role))
  }

  if (pathname.startsWith('/admin') && role !== 'admin') {
    return redirectWithCookies(request, response, getDashboardPath(role))
  }

  if (
    role === 'admin' &&
    (pathname.startsWith('/brand') ||
      pathname.startsWith('/creator') ||
      pathname.startsWith('/member'))
  ) {
    return redirectWithCookies(request, response, getDashboardPath(role))
  }

  if (isOnboardingRoute) {
    const expectedOnboarding = getOnboardingPath(role)

    if (pathname !== expectedOnboarding && !pathname.startsWith(expectedOnboarding)) {
      return redirectWithCookies(request, response, expectedOnboarding)
    }
  }

  return response
}
