import { cookies } from 'next/headers'

import type { UserRole } from '@/lib/validations/auth'

export type DevPortalRole = UserRole | 'admin'

export const DEV_PORTAL_ROLE_COOKIE = 'dev_portal_role'

/** Local testing only — never enable in production. */
export const isDevBypassEnabled = (): boolean =>
  process.env.NODE_ENV !== 'production' &&
  process.env.DEV_BYPASS_AUTH === 'true'

export const getDevPortalRole = async (): Promise<DevPortalRole> => {
  const cookieStore = await cookies()
  const value = cookieStore.get(DEV_PORTAL_ROLE_COOKIE)?.value

  if (
    value === 'brand' ||
    value === 'creator' ||
    value === 'end_user' ||
    value === 'admin'
  ) {
    return value
  }

  return 'brand'
}

export const getDevDashboardPath = (role: DevPortalRole): string => {
  switch (role) {
    case 'brand':
      return '/brand/dashboard'
    case 'creator':
      return '/creator/dashboard'
    case 'end_user':
      return '/member/dashboard'
    case 'admin':
      return '/admin/users'
    default:
      return '/brand/dashboard'
  }
}
