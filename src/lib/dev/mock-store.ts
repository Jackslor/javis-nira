import type { User } from '@supabase/supabase-js'

import type { ProfileRow, SessionData } from '@/actions/auth'
import type { CampaignPayload, CampaignRow } from '@/actions/campaigns'
import type { ProfilePayload } from '@/actions/profile'
import type {
  CreateCampaignInput,
  PublishCampaignInput,
  UpdateCampaignInput,
} from '@/lib/validations/campaign'
import type { UserRole } from '@/lib/validations/auth'

export const DEV_USER_ID = '00000000-0000-0000-0000-000000000001'
export const DEV_BRAND_ID = '00000000-0000-0000-0000-000000000010'
export const DEV_CREATOR_ID = '00000000-0000-0000-0000-000000000020'

export let mockEndUserPointsBalance = 50

export const getMockEndUserPointsBalance = (): number => mockEndUserPointsBalance

export const addMockEndUserPoints = (delta: number): number => {
  mockEndUserPointsBalance += delta
  return mockEndUserPointsBalance
}

const now = () => new Date().toISOString()

type MockRole = UserRole | 'admin'

const mockUser = (role: MockRole): User =>
  ({
    id: DEV_USER_ID,
    email: role === 'admin' ? 'dev-admin@test.local' : `dev-${role}@test.local`,
    app_metadata: {},
    user_metadata: { role },
    aud: 'authenticated',
    created_at: now(),
  }) as User

const mockProfileRow = (role: MockRole): ProfileRow => ({
  id: DEV_USER_ID,
  role,
  email: role === 'admin' ? 'dev-admin@test.local' : `dev-${role}@test.local`,
  full_name: role === 'admin' ? 'Dev admin' : `Dev ${role.replace('_', ' ')}`,
  avatar_url: null,
  onboarding_completed_at: now(),
})

export const getMockSession = (role: MockRole): SessionData => ({
  user: mockUser(role),
  profile: mockProfileRow(role),
})

export const getMockProfilePayload = (role: MockRole): ProfilePayload => {
  const base: ProfilePayload = {
    profile: {
      id: DEV_USER_ID,
      role,
      email: role === 'admin' ? 'dev-admin@test.local' : `dev-${role}@test.local`,
      fullName: role === 'admin' ? 'Dev admin' : `Dev ${role.replace('_', ' ')}`,
      avatarUrl: null,
      onboardingCompletedAt: now(),
    },
  }

  if (role === 'brand') {
    base.brand = {
      companyName: 'Dev Test Brand Co.',
      industry: 'Tech',
      website: 'https://example.com',
    }
  }

  if (role === 'creator') {
    base.creator = {
      bio: 'Mock creator for local testing.',
      contentCategory: 'Lifestyle',
      socialHandles: { instagram: '@devcreator' },
    }
  }

  if (role === 'end_user') {
    base.endUser = {
      location: 'Test City',
      pointsBalance: mockEndUserPointsBalance,
    }
  }

  return base
}

let campaigns: CampaignRow[] = [
  {
    id: '00000000-0000-0000-0000-000000000100',
    brand_id: DEV_BRAND_ID,
    name: 'Sample Summer Campaign',
    description: 'Pre-loaded draft campaign for UI testing.',
    objective: 'Drive awareness',
    content_type_required: 'post',
    reward_type: 'cash',
    reward_amount: 250,
    reward_description: null,
    starts_at: now(),
    ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    max_creators: 5,
    status: 'draft',
    published_at: null,
    deal_title: null,
    deal_description: null,
    claim_type: null,
    promo_code: null,
    claim_url: null,
    deal_expires_at: null,
    created_at: now(),
    updated_at: now(),
  },
  {
    id: '00000000-0000-0000-0000-000000000101',
    brand_id: DEV_BRAND_ID,
    name: 'Active Lifestyle Collab',
    description:
      'Published campaign for creator feed testing. Create a lifestyle post featuring our product.',
    objective: 'Engagement',
    content_type_required: 'reel',
    reward_type: 'cash',
    reward_amount: 150,
    reward_description: 'Paid within 14 days of approval',
    starts_at: now(),
    ends_at: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
    max_creators: 10,
    status: 'active',
    published_at: now(),
    deal_title: 'Member perk: 15% off',
    deal_description: 'Exclusive discount for members',
    claim_type: 'promo_code',
    promo_code: 'LIFE15',
    claim_url: null,
    deal_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: now(),
    updated_at: now(),
  },
]

export const getMockActiveCampaignRows = (): CampaignRow[] =>
  campaigns.filter(
    (c) => c.status === 'active' && new Date(c.ends_at) > new Date(),
  )

export const getMockCampaignRowById = (id: string): CampaignRow | undefined =>
  campaigns.find((c) => c.id === id)

const rowToPayload = (row: CampaignRow): CampaignPayload => ({
  id: row.id,
  name: row.name,
  description: row.description,
  objective: row.objective,
  contentTypeRequired: row.content_type_required,
  rewardType: row.reward_type,
  rewardAmount: row.reward_amount,
  rewardDescription: row.reward_description,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  maxCreators: row.max_creators,
  status: row.status,
  publishedAt: row.published_at,
  dealTitle: row.deal_title,
  dealDescription: row.deal_description,
  claimType: row.claim_type,
  promoCode: row.promo_code,
  claimUrl: row.claim_url,
  dealExpiresAt: row.deal_expires_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const mockListCampaigns = (): CampaignPayload[] =>
  [...campaigns]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
    .map(rowToPayload)

export const mockGetCampaign = (id: string): CampaignPayload | null => {
  const row = campaigns.find((c) => c.id === id)
  return row ? rowToPayload(row) : null
}

export const mockUpdateCampaign = (
  id: string,
  input: UpdateCampaignInput,
): CampaignPayload | null => {
  const index = campaigns.findIndex((c) => c.id === id)

  if (index === -1) {
    return null
  }

  const updated: CampaignRow = {
    ...campaigns[index],
    name: input.name,
    description: input.description,
    objective: input.objective ?? null,
    content_type_required: input.contentTypeRequired,
    reward_type: input.rewardType,
    reward_amount: input.rewardAmount ?? null,
    reward_description: input.rewardDescription ?? null,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    max_creators: input.maxCreators,
    updated_at: now(),
  }

  campaigns[index] = updated
  return rowToPayload(updated)
}

export const mockCreateCampaign = (input: CreateCampaignInput): CampaignPayload => {
  const row: CampaignRow = {
    id: crypto.randomUUID(),
    brand_id: DEV_BRAND_ID,
    name: input.name,
    description: input.description,
    objective: input.objective ?? null,
    content_type_required: input.contentTypeRequired,
    reward_type: input.rewardType,
    reward_amount: input.rewardAmount ?? null,
    reward_description: input.rewardDescription ?? null,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    max_creators: input.maxCreators,
    status: 'draft',
    published_at: null,
    deal_title: null,
    deal_description: null,
    claim_type: null,
    promo_code: null,
    claim_url: null,
    deal_expires_at: null,
    created_at: now(),
    updated_at: now(),
  }

  campaigns = [row, ...campaigns]
  return rowToPayload(row)
}

export const mockPublishCampaign = (
  id: string,
  input: PublishCampaignInput,
): CampaignPayload | null => {
  const index = campaigns.findIndex((c) => c.id === id)

  if (index === -1) {
    return null
  }

  const updated: CampaignRow = {
    ...campaigns[index],
    status: 'active',
    published_at: now(),
    deal_title: input.dealTitle,
    deal_description: input.dealDescription,
    claim_type: input.claimType,
    promo_code: input.claimType === 'promo_code' ? input.promoCode ?? null : null,
    claim_url:
      input.claimType === 'external_link' ? input.claimUrl || null : null,
    deal_expires_at: input.dealExpiresAt ?? null,
    updated_at: now(),
  }

  campaigns[index] = updated
  return rowToPayload(updated)
}

export const mockUnpublishCampaign = (id: string): CampaignPayload | null => {
  const index = campaigns.findIndex((c) => c.id === id)

  if (index === -1) {
    return null
  }

  campaigns[index] = {
    ...campaigns[index],
    status: 'draft',
    published_at: null,
    updated_at: now(),
  }

  return rowToPayload(campaigns[index])
}

export const mockCompleteCampaign = (id: string): CampaignPayload | null => {
  const index = campaigns.findIndex((c) => c.id === id)

  if (index === -1) {
    return null
  }

  campaigns[index] = {
    ...campaigns[index],
    status: 'completed',
    updated_at: now(),
  }

  return rowToPayload(campaigns[index])
}
