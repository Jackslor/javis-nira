import type { DealPayload } from '@/actions/deals'
import type { DealSearchInput } from '@/lib/validations/deal'

import {
  addMockEndUserPoints,
  getMockActiveCampaignRows,
  getMockCampaignRowById,
  getMockEndUserPointsBalance,
} from '@/lib/dev/mock-store'

export type PointsAction = 'signup' | 'save_deal' | 'visit_deal'

const DEV_BRAND_NAME = 'Dev Test Brand Co.'

const POINTS_BY_ACTION: Record<PointsAction, number> = {
  signup: 50,
  save_deal: 10,
  visit_deal: 5,
}

const ledger = new Set<string>()

const savedByProfile = new Map<string, Set<string>>()

const ledgerKey = (
  profileId: string,
  action: PointsAction,
  referenceId?: string,
): string => `${profileId}:${action}:${referenceId ?? ''}`

export const getMockPointsBalance = (): number => getMockEndUserPointsBalance()

export const mockAwardPoints = (
  profileId: string,
  action: PointsAction,
  referenceId?: string,
): number => {
  const key = ledgerKey(profileId, action, referenceId)

  if (ledger.has(key)) {
    return getMockEndUserPointsBalance()
  }

  ledger.add(key)
  return addMockEndUserPoints(POINTS_BY_ACTION[action])
}

const rowToDeal = (row: ReturnType<typeof getMockActiveCampaignRows>[number]): DealPayload => ({
  id: row.id,
  campaignName: row.name,
  brandName: DEV_BRAND_NAME,
  dealTitle: row.deal_title ?? row.name,
  dealDescription: row.deal_description ?? row.description,
  claimType: row.claim_type ?? 'promo_code',
  promoCode: row.promo_code,
  claimUrl: row.claim_url,
  dealExpiresAt: row.deal_expires_at,
  publishedAt: row.published_at,
})

const dealHasFields = (row: ReturnType<typeof getMockCampaignRowById> extends infer T ? T : never) =>
  row != null && row.deal_title != null && row.status === 'active'

export const mockListDeals = (
  profileId: string,
  filters?: DealSearchInput,
): DealPayload[] => {
  const keyword = filters?.keyword?.trim().toLowerCase()
  const page = filters?.page ?? 1
  const pageSize = filters?.pageSize ?? 20
  const saved = savedByProfile.get(profileId) ?? new Set<string>()

  let rows = getMockActiveCampaignRows().filter((r) => r.deal_title != null)

  if (keyword) {
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(keyword) ||
        (r.deal_title?.toLowerCase().includes(keyword) ?? false) ||
        (r.deal_description?.toLowerCase().includes(keyword) ?? false),
    )
  }

  const start = (page - 1) * pageSize

  return rows.slice(start, start + pageSize).map((row) => ({
    ...rowToDeal(row),
    isSaved: saved.has(row.id),
  }))
}

export const mockGetDeal = (
  profileId: string,
  campaignId: string,
): DealPayload | null => {
  const row = getMockCampaignRowById(campaignId)

  if (!dealHasFields(row)) {
    return null
  }

  const saved = savedByProfile.get(profileId) ?? new Set<string>()

  return {
    ...rowToDeal(row!),
    isSaved: saved.has(campaignId),
  }
}

export const mockSaveDeal = (
  profileId: string,
  campaignId: string,
): { data: DealPayload } | { error: string } => {
  const row = getMockCampaignRowById(campaignId)

  if (!dealHasFields(row)) {
    return { error: 'Deal not found' }
  }

  const saved = savedByProfile.get(profileId) ?? new Set<string>()
  saved.add(campaignId)
  savedByProfile.set(profileId, saved)

  mockAwardPoints(profileId, 'save_deal', campaignId)

  return {
    data: {
      ...rowToDeal(row!),
      isSaved: true,
    },
  }
}

export const mockUnsaveDeal = (
  profileId: string,
  campaignId: string,
): { error: string } | void => {
  const saved = savedByProfile.get(profileId)

  if (!saved?.has(campaignId)) {
    return { error: 'Deal is not saved' }
  }

  saved.delete(campaignId)
}

export const mockListSavedDeals = (profileId: string): DealPayload[] => {
  const saved = savedByProfile.get(profileId) ?? new Set<string>()

  return [...saved]
    .map((id) => getMockCampaignRowById(id))
    .filter((row): row is NonNullable<typeof row> => dealHasFields(row))
    .map((row) => ({
      ...rowToDeal(row),
      isSaved: true,
    }))
}
