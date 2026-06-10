'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import {
  DEV_PORTAL_ROLE_COOKIE,
  getDevDashboardPath,
  isDevBypassEnabled,
} from '@/lib/dev/bypass'
import type { DevPortalRole } from '@/lib/dev/bypass'

const enterDevPortal = async (role: DevPortalRole): Promise<void> => {
  if (!isDevBypassEnabled()) {
    redirect('/')
    return
  }

  const cookieStore = await cookies()
  cookieStore.set(DEV_PORTAL_ROLE_COOKIE, role, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
  })

  redirect(getDevDashboardPath(role))
}

export const enterDevPortalAsBrand = async (): Promise<void> =>
  enterDevPortal('brand')

export const enterDevPortalAsCreator = async (): Promise<void> =>
  enterDevPortal('creator')

export const enterDevPortalAsMember = async (): Promise<void> =>
  enterDevPortal('end_user')

export const enterDevPortalAsAdmin = async (): Promise<void> =>
  enterDevPortal('admin')

export const clearDevPortal = async (): Promise<void> => {
  if (!isDevBypassEnabled()) {
    redirect('/')
  }

  const cookieStore = await cookies()
  cookieStore.delete(DEV_PORTAL_ROLE_COOKIE)
  redirect('/dev')
}
