'use server'

import { revalidatePath } from 'next/cache'

import { getSession } from '@/actions/auth'
import { isDevBypassEnabled } from '@/lib/dev/bypass'
import {
  mockCreateModerationFlag,
  mockListAdminApplications,
  mockListAdminCampaigns,
  mockListAdminUsers,
  mockListModerationFlags,
  mockUpdateModerationFlag,
} from '@/lib/dev/mock-admin'
import { createClient } from '@/lib/supabase/server'
import {
  createModerationFlagSchema,
  updateModerationFlagSchema,
  type CreateModerationFlagInput,
  type UpdateModerationFlagInput,
} from '@/lib/validations/admin'

export type AdminUserRow = {
  id: string
  email: string
  fullName: string | null
  role: string
  createdAt: string
}

export type AdminCampaignRow = {
  id: string
  name: string
  status: string
  brandName: string
  publishedAt: string | null
  createdAt: string
}

export type AdminApplicationRow = {
  id: string
  campaignName: string
  creatorName: string | null
  status: string
  createdAt: string
}

export type ModerationFlagPayload = {
  id: string
  flaggedBy: string
  targetType: 'campaign' | 'profile' | 'application'
  targetId: string
  reason: string
  notes: string | null
  status: 'open' | 'resolved' | 'dismissed'
  createdAt: string
  updatedAt: string
}

type ActionError = { data: null; error: string }
type ActionSuccess<T> = { data: T; error: null }

const fail = (message: string): ActionError => ({ data: null, error: message })

const firstJoined = <T>(value: T | T[] | null | undefined): T | undefined =>
  Array.isArray(value) ? value[0] : value ?? undefined

const requireAdmin = async (): Promise<ActionSuccess<{ userId: string }> | ActionError> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  if (session.data.profile.role !== 'admin') {
    return fail('You do not have access to this area')
  }

  return { data: { userId: session.data.user.id }, error: null }
}

export const listAdminUsers = async (): Promise<
  ActionSuccess<AdminUserRow[]> | ActionError
> => {
  const adminResult = await requireAdmin()

  if (adminResult.error !== null) {
    return adminResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockListAdminUsers(), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, created_at')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    console.error('[listAdminUsers]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  return {
    data: (data ?? []).map((row) => ({
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role,
      createdAt: row.created_at,
    })),
    error: null,
  }
}

export const listAdminCampaigns = async (): Promise<
  ActionSuccess<AdminCampaignRow[]> | ActionError
> => {
  const adminResult = await requireAdmin()

  if (adminResult.error !== null) {
    return adminResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockListAdminCampaigns(), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .select(
      `
      id,
      name,
      status,
      published_at,
      created_at,
      brands!inner ( company_name )
    `,
    )
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    console.error('[listAdminCampaigns]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const items: AdminCampaignRow[] = (data ?? []).map((row) => {
    const brand = firstJoined(
      row.brands as { company_name: string } | { company_name: string }[],
    )

    return {
      id: row.id,
      name: row.name,
      status: row.status,
      brandName: brand?.company_name ?? 'Brand',
      publishedAt: row.published_at,
      createdAt: row.created_at,
    }
  })

  return { data: items, error: null }
}

export const listAdminApplications = async (): Promise<
  ActionSuccess<AdminApplicationRow[]> | ActionError
> => {
  const adminResult = await requireAdmin()

  if (adminResult.error !== null) {
    return adminResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockListAdminApplications(), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaign_applications')
    .select(
      `
      id,
      status,
      created_at,
      campaigns!inner ( name ),
      creators!inner (
        profiles!inner ( full_name )
      )
    `,
    )
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    console.error('[listAdminApplications]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const items: AdminApplicationRow[] = (data ?? []).map((row) => {
    const campaign = firstJoined(
      row.campaigns as { name: string } | { name: string }[],
    )
    const creatorsJoined = row.creators as
      | { profiles: { full_name: string | null } | { full_name: string | null }[] }
      | { profiles: { full_name: string | null } | { full_name: string | null }[] }[]
    const creators = Array.isArray(creatorsJoined) ? creatorsJoined[0] : creatorsJoined
    const profile = firstJoined(creators?.profiles)

    return {
      id: row.id,
      campaignName: campaign?.name ?? 'Campaign',
      creatorName: profile?.full_name ?? null,
      status: row.status,
      createdAt: row.created_at,
    }
  })

  return { data: items, error: null }
}

export const listModerationFlags = async (): Promise<
  ActionSuccess<ModerationFlagPayload[]> | ActionError
> => {
  const adminResult = await requireAdmin()

  if (adminResult.error !== null) {
    return adminResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockListModerationFlags(), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_moderation_flags')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    console.error('[listModerationFlags]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  return {
    data: (data ?? []).map((row) => ({
      id: row.id,
      flaggedBy: row.flagged_by,
      targetType: row.target_type,
      targetId: row.target_id,
      reason: row.reason,
      notes: row.notes,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    error: null,
  }
}

export const createModerationFlag = async (
  input: CreateModerationFlagInput,
): Promise<ActionSuccess<ModerationFlagPayload> | ActionError> => {
  const parsed = createModerationFlagSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const adminResult = await requireAdmin()

  if (adminResult.error !== null) {
    return adminResult
  }

  if (isDevBypassEnabled()) {
    const data = mockCreateModerationFlag(adminResult.data.userId, parsed.data)
    revalidatePath('/admin/moderation')
    return { data, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_moderation_flags')
    .insert({
      flagged_by: adminResult.data.userId,
      target_type: parsed.data.targetType,
      target_id: parsed.data.targetId,
      reason: parsed.data.reason,
      notes: parsed.data.notes ?? null,
    })
    .select('*')
    .single()

  if (error) {
    console.error('[createModerationFlag]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/admin/moderation')

  return {
    data: {
      id: data.id,
      flaggedBy: data.flagged_by,
      targetType: data.target_type,
      targetId: data.target_id,
      reason: data.reason,
      notes: data.notes,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  }
}

export const updateModerationFlag = async (
  flagId: string,
  input: UpdateModerationFlagInput,
): Promise<ActionSuccess<ModerationFlagPayload> | ActionError> => {
  const parsed = updateModerationFlagSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const adminResult = await requireAdmin()

  if (adminResult.error !== null) {
    return adminResult
  }

  if (isDevBypassEnabled()) {
    const result = mockUpdateModerationFlag(flagId, parsed.data)

    if ('error' in result) {
      return fail(result.error)
    }

    revalidatePath('/admin/moderation')
    return { data: result.data, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_moderation_flags')
    .update({
      status: parsed.data.status,
      notes: parsed.data.notes,
    })
    .eq('id', flagId)
    .select('*')
    .single()

  if (error) {
    console.error('[updateModerationFlag]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/admin/moderation')

  return {
    data: {
      id: data.id,
      flaggedBy: data.flagged_by,
      targetType: data.target_type,
      targetId: data.target_id,
      reason: data.reason,
      notes: data.notes,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  }
}
