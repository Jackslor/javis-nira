import type {
  ApplicationPayload,
  CampaignFeedItem,
  CreatorEarnings,
  MyApplicationItem,
  RewardStatus,
} from '@/actions/applications'
import type { CampaignRow } from '@/actions/campaigns'
import type {
  ApplyToCampaignInput,
  ReviewApplicationInput,
  SubmitDeliverableInput,
  UpdateRewardStatusInput,
} from '@/lib/validations/application'

import {
  DEV_CREATOR_ID,
  getMockActiveCampaignRows,
  getMockCampaignRowById,
} from '@/lib/dev/mock-store'

export { DEV_CREATOR_ID }

const DEV_BRAND_NAME = 'Dev Test Brand Co.'

const now = () => new Date().toISOString()

type MockApplicationRow = {
  id: string
  campaign_id: string
  creator_id: string
  status: 'pending' | 'accepted' | 'rejected'
  pitch: string | null
  submission_url: string | null
  submission_storage_path: string | null
  submitted_at: string | null
  reward_status: RewardStatus | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

let applications: MockApplicationRow[] = []

const rowToFeedItem = (row: CampaignRow): CampaignFeedItem => ({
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
  brandName: DEV_BRAND_NAME,
})

const rowToApplication = (row: MockApplicationRow): ApplicationPayload => ({
  id: row.id,
  campaignId: row.campaign_id,
  status: row.status,
  pitch: row.pitch,
  submissionUrl: row.submission_url,
  submissionStoragePath: row.submission_storage_path,
  submittedAt: row.submitted_at,
  rewardStatus: row.reward_status,
  reviewedAt: row.reviewed_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const mockListCampaignFeed = (filters: {
  contentType?: string
  page: number
  pageSize: number
}): CampaignFeedItem[] => {
  let rows = getMockActiveCampaignRows()

  if (filters.contentType) {
    rows = rows.filter((r) => r.content_type_required === filters.contentType)
  }

  const start = (filters.page - 1) * filters.pageSize
  return rows.slice(start, start + filters.pageSize).map(rowToFeedItem)
}

export const mockGetCreatorCampaign = (
  campaignId: string,
): CampaignFeedItem | null => {
  const row = getMockCampaignRowById(campaignId)

  if (!row || row.status !== 'active') {
    return null
  }

  return rowToFeedItem(row)
}

export const mockApplyToCampaign = (
  campaignId: string,
  creatorId: string,
  input: ApplyToCampaignInput,
): { data: ApplicationPayload } | { error: string } => {
  const campaign = getMockCampaignRowById(campaignId)

  if (!campaign || campaign.status !== 'active') {
    return { error: 'Campaign not found' }
  }

  if (applications.some((a) => a.campaign_id === campaignId && a.creator_id === creatorId)) {
    return { error: 'You have already applied to this campaign' }
  }

  const row: MockApplicationRow = {
    id: crypto.randomUUID(),
    campaign_id: campaignId,
    creator_id: creatorId,
    status: 'pending',
    pitch: input.pitch ?? null,
    submission_url: null,
    submission_storage_path: null,
    submitted_at: null,
    reward_status: null,
    reviewed_at: null,
    created_at: now(),
    updated_at: now(),
  }

  applications = [row, ...applications]
  return { data: rowToApplication(row) }
}

export const mockListMyApplications = (creatorId: string): MyApplicationItem[] =>
  applications
    .filter((a) => a.creator_id === creatorId)
    .map((a) => {
      const campaign = getMockCampaignRowById(a.campaign_id)

      if (!campaign) {
        throw new Error('Campaign missing for application')
      }

      return {
        ...rowToApplication(a),
        campaign: rowToFeedItem(campaign),
      }
    })

export const mockSubmitDeliverable = (
  campaignId: string,
  creatorId: string,
  input: SubmitDeliverableInput,
): { data: ApplicationPayload } | { error: string } => {
  const index = applications.findIndex(
    (a) => a.campaign_id === campaignId && a.creator_id === creatorId,
  )

  if (index === -1) {
    return { error: 'Application not found' }
  }

  if (applications[index].status !== 'accepted') {
    return { error: 'You can only submit deliverables for accepted applications' }
  }

  applications[index] = {
    ...applications[index],
    submission_url: input.submissionUrl,
    submitted_at: now(),
    updated_at: now(),
  }

  return { data: rowToApplication(applications[index]) }
}

export const mockGetCreatorEarnings = (creatorId: string): CreatorEarnings => {
  let pending = 0
  let approved = 0
  let paid = 0

  const items = applications
    .filter(
      (a) =>
        a.creator_id === creatorId &&
        a.status === 'accepted' &&
        a.reward_status !== null,
    )
    .map((a) => {
      const campaign = getMockCampaignRowById(a.campaign_id)
      const amount = campaign?.reward_amount ?? 0

      if (a.reward_status === 'pending') pending += amount
      if (a.reward_status === 'approved') approved += amount
      if (a.reward_status === 'paid') paid += amount

      return {
        applicationId: a.id,
        campaignName: campaign?.name ?? 'Campaign',
        rewardAmount: campaign?.reward_amount ?? null,
        rewardStatus: a.reward_status as RewardStatus,
      }
    })

  return { pending, approved, paid, items }
}

export const mockListCampaignApplications = (
  campaignId: string,
): ApplicationPayload[] =>
  applications
    .filter((a) => a.campaign_id === campaignId)
    .map((a) => ({
      ...rowToApplication(a),
      creatorName: 'Dev creator',
    }))

export const mockReviewApplication = (
  applicationId: string,
  input: ReviewApplicationInput,
): { data: ApplicationPayload } | { error: string } => {
  const index = applications.findIndex((a) => a.id === applicationId)

  if (index === -1) {
    return { error: 'Application not found' }
  }

  if (applications[index].status !== 'pending') {
    return { error: 'This application has already been reviewed' }
  }

  applications[index] = {
    ...applications[index],
    status: input.status,
    reviewed_at: now(),
    reward_status: input.status === 'accepted' ? 'pending' : null,
    updated_at: now(),
  }

  return { data: rowToApplication(applications[index]) }
}

export const mockUpdateApplicationRewardStatus = (
  applicationId: string,
  input: UpdateRewardStatusInput,
): { data: ApplicationPayload } | { error: string } => {
  const index = applications.findIndex((a) => a.id === applicationId)

  if (index === -1) {
    return { error: 'Application not found' }
  }

  if (applications[index].status !== 'accepted') {
    return { error: 'Reward status can only be updated for accepted applications' }
  }

  applications[index] = {
    ...applications[index],
    reward_status: input.rewardStatus,
    updated_at: now(),
  }

  return { data: rowToApplication(applications[index]) }
}
