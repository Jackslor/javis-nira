import type {
  AdminApplicationRow,
  AdminCampaignRow,
  AdminUserRow,
  ModerationFlagPayload,
} from '@/actions/admin'
import type {
  CreateModerationFlagInput,
  UpdateModerationFlagInput,
} from '@/lib/validations/admin'

import { DEV_USER_ID, getMockActiveCampaignRows } from '@/lib/dev/mock-store'

const now = () => new Date().toISOString()

let moderationFlags: ModerationFlagPayload[] = []

export const mockListAdminUsers = (): AdminUserRow[] => [
  {
    id: DEV_USER_ID,
    email: 'dev-brand@test.local',
    fullName: 'Dev brand',
    role: 'brand',
    createdAt: now(),
  },
  {
    id: '00000000-0000-0000-0000-000000000021',
    email: 'dev-creator@test.local',
    fullName: 'Dev creator',
    role: 'creator',
    createdAt: now(),
  },
  {
    id: '00000000-0000-0000-0000-000000000022',
    email: 'dev-end_user@test.local',
    fullName: 'Dev end user',
    role: 'end_user',
    createdAt: now(),
  },
  {
    id: '00000000-0000-0000-0000-000000000099',
    email: 'dev-admin@test.local',
    fullName: 'Dev admin',
    role: 'admin',
    createdAt: now(),
  },
]

export const mockListAdminCampaigns = (): AdminCampaignRow[] =>
  getMockActiveCampaignRows().map((row) => ({
    id: row.id,
    name: row.name,
    status: row.status,
    brandName: 'Dev Test Brand Co.',
    publishedAt: row.published_at,
    createdAt: row.created_at,
  }))

export const mockListAdminApplications = (): AdminApplicationRow[] => []

export const mockListModerationFlags = (): ModerationFlagPayload[] =>
  [...moderationFlags].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )

export const mockCreateModerationFlag = (
  adminId: string,
  input: CreateModerationFlagInput,
): ModerationFlagPayload => {
  const row: ModerationFlagPayload = {
    id: crypto.randomUUID(),
    flaggedBy: adminId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    notes: input.notes ?? null,
    status: 'open',
    createdAt: now(),
    updatedAt: now(),
  }

  moderationFlags = [row, ...moderationFlags]
  return row
}

export const mockUpdateModerationFlag = (
  flagId: string,
  input: UpdateModerationFlagInput,
): { data: ModerationFlagPayload } | { error: string } => {
  const index = moderationFlags.findIndex((f) => f.id === flagId)

  if (index === -1) {
    return { error: 'Flag not found' }
  }

  moderationFlags[index] = {
    ...moderationFlags[index],
    status: input.status,
    notes: input.notes ?? moderationFlags[index].notes,
    updatedAt: now(),
  }

  return { data: moderationFlags[index] }
}
