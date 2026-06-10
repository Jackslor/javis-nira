'use server'

import { revalidatePath } from 'next/cache'

import { getSession } from '@/actions/auth'
import type { CampaignPayload } from '@/actions/campaigns'
import { isDevBypassEnabled } from '@/lib/dev/bypass'
import { DEV_USER_ID, getMockCampaignRowById } from '@/lib/dev/mock-store'
import {
  getDevBrandProfileId,
  notifyApplicationReceived,
  notifyApplicationReviewed,
} from '@/lib/notifications/emit'
import {
  DEV_CREATOR_ID,
  mockApplyToCampaign,
  mockGetCreatorCampaign,
  mockGetCreatorEarnings,
  mockListCampaignApplications,
  mockListCampaignFeed,
  mockListMyApplications,
  mockReviewApplication,
  mockSubmitDeliverable,
  mockUpdateApplicationRewardStatus,
} from '@/lib/dev/mock-applications'
import { createClient } from '@/lib/supabase/server'
import {
  applyToCampaignSchema,
  campaignFeedFiltersSchema,
  reviewApplicationSchema,
  submitDeliverableSchema,
  updateRewardStatusSchema,
  type ApplyToCampaignInput,
  type CampaignFeedFilters,
  type ReviewApplicationInput,
  type SubmitDeliverableInput,
  type UpdateRewardStatusInput,
} from '@/lib/validations/application'

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected'
export type RewardStatus = 'pending' | 'approved' | 'paid'

export type CampaignFeedItem = {
  id: string
  name: string
  description: string
  objective: string | null
  contentTypeRequired: string
  rewardType: CampaignPayload['rewardType']
  rewardAmount: number | null
  rewardDescription: string | null
  startsAt: string
  endsAt: string
  maxCreators: number
  brandName: string
}

export type ApplicationPayload = {
  id: string
  campaignId: string
  status: ApplicationStatus
  pitch: string | null
  submissionUrl: string | null
  submissionStoragePath: string | null
  submittedAt: string | null
  rewardStatus: RewardStatus | null
  reviewedAt: string | null
  createdAt: string
  updatedAt: string
  campaignName?: string
  creatorName?: string
}

export type MyApplicationItem = ApplicationPayload & {
  campaign: CampaignFeedItem
}

export type CreatorEarnings = {
  pending: number
  approved: number
  paid: number
  items: {
    applicationId: string
    campaignName: string
    rewardAmount: number | null
    rewardStatus: RewardStatus
  }[]
}

type ApplicationRow = {
  id: string
  campaign_id: string
  creator_id: string
  status: ApplicationStatus
  pitch: string | null
  submission_url: string | null
  submission_storage_path: string | null
  submitted_at: string | null
  reward_status: RewardStatus | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

type ActionError = { data: null; error: string }
type ActionSuccess<T> = { data: T; error: null }

const fail = (message: string): ActionError => ({ data: null, error: message })

const firstJoined = <T>(value: T | T[] | null | undefined): T | undefined =>
  Array.isArray(value) ? value[0] : value ?? undefined

const toApplicationPayload = (row: ApplicationRow): ApplicationPayload => ({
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

const requireCreator = async (): Promise<
  ActionSuccess<{ userId: string; creatorId: string }> | ActionError
> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  if (session.data.profile.role !== 'creator') {
    return fail('You do not have access to this area')
  }

  if (isDevBypassEnabled()) {
    return {
      data: { userId: session.data.user.id, creatorId: DEV_CREATOR_ID },
      error: null,
    }
  }

  const supabase = await createClient()
  const { data: creator, error } = await supabase
    .from('creators')
    .select('id')
    .eq('profile_id', session.data.user.id)
    .maybeSingle()

  if (error || !creator) {
    console.error('[requireCreator]', error?.message ?? 'no creator row')
    return fail('Creator profile not found')
  }

  return {
    data: { userId: session.data.user.id, creatorId: creator.id },
    error: null,
  }
}

const requireBrandForCampaign = async (
  campaignId: string,
): Promise<ActionSuccess<{ brandId: string }> | ActionError> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  if (session.data.profile.role !== 'brand') {
    return fail('You do not have access to this area')
  }

  if (isDevBypassEnabled()) {
    return { data: { brandId: '00000000-0000-0000-0000-000000000010' }, error: null }
  }

  const supabase = await createClient()
  const { data: brand, error: brandError } = await supabase
    .from('brands')
    .select('id')
    .eq('profile_id', session.data.user.id)
    .maybeSingle()

  if (brandError || !brand) {
    return fail('Brand profile not found')
  }

  const { data: campaign, error: campaignError } = await supabase
    .from('campaigns')
    .select('id')
    .eq('id', campaignId)
    .eq('brand_id', brand.id)
    .maybeSingle()

  if (campaignError || !campaign) {
    return fail('Campaign not found')
  }

  return { data: { brandId: brand.id }, error: null }
}

export const listCampaignFeed = async (
  filters?: CampaignFeedFilters,
): Promise<ActionSuccess<CampaignFeedItem[]> | ActionError> => {
  const creatorResult = await requireCreator()

  if (creatorResult.error !== null) {
    return creatorResult
  }

  const parsed = campaignFeedFiltersSchema.safeParse(filters ?? {})

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid filters')
  }

  const page = parsed.data.page ?? 1
  const pageSize = parsed.data.pageSize ?? 20
  const contentType = parsed.data.contentType

  if (isDevBypassEnabled()) {
    return {
      data: mockListCampaignFeed({ contentType, page, pageSize }),
      error: null,
    }
  }

  const supabase = await createClient()
  let query = supabase
    .from('campaigns')
    .select(
      `
      id,
      name,
      description,
      objective,
      content_type_required,
      reward_type,
      reward_amount,
      reward_description,
      starts_at,
      ends_at,
      max_creators,
      brands!inner ( company_name )
    `,
    )
    .eq('status', 'active')
    .gt('ends_at', new Date().toISOString())
    .order('published_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (contentType) {
    query = query.eq('content_type_required', contentType)
  }

  const { data, error } = await query

  if (error) {
    console.error('[listCampaignFeed]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const items: CampaignFeedItem[] = (data ?? []).map((row) => {
    const brand = row.brands as { company_name: string } | { company_name: string }[]
    const brandName = Array.isArray(brand) ? brand[0]?.company_name : brand.company_name

    return {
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
      brandName: brandName ?? 'Brand',
    }
  })

  return { data: items, error: null }
}

export const getCreatorCampaign = async (
  campaignId: string,
): Promise<ActionSuccess<CampaignFeedItem> | ActionError> => {
  const creatorResult = await requireCreator()

  if (creatorResult.error !== null) {
    return creatorResult
  }

  if (isDevBypassEnabled()) {
    const campaign = mockGetCreatorCampaign(campaignId)

    if (!campaign) {
      return fail('Campaign not found')
    }

    return { data: campaign, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .select(
      `
      id,
      name,
      description,
      objective,
      content_type_required,
      reward_type,
      reward_amount,
      reward_description,
      starts_at,
      ends_at,
      max_creators,
      brands!inner ( company_name )
    `,
    )
    .eq('id', campaignId)
    .eq('status', 'active')
    .maybeSingle()

  if (error) {
    console.error('[getCreatorCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  if (!data) {
    return fail('Campaign not found')
  }

  const brand = data.brands as { company_name: string } | { company_name: string }[]
  const brandName = Array.isArray(brand) ? brand[0]?.company_name : brand.company_name

  return {
    data: {
      id: data.id,
      name: data.name,
      description: data.description,
      objective: data.objective,
      contentTypeRequired: data.content_type_required,
      rewardType: data.reward_type,
      rewardAmount: data.reward_amount,
      rewardDescription: data.reward_description,
      startsAt: data.starts_at,
      endsAt: data.ends_at,
      maxCreators: data.max_creators,
      brandName: brandName ?? 'Brand',
    },
    error: null,
  }
}

export const applyToCampaign = async (
  campaignId: string,
  input: ApplyToCampaignInput,
): Promise<ActionSuccess<ApplicationPayload> | ActionError> => {
  const parsed = applyToCampaignSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const creatorResult = await requireCreator()

  if (creatorResult.error !== null) {
    return creatorResult
  }

  if (isDevBypassEnabled()) {
    const result = mockApplyToCampaign(campaignId, creatorResult.data.creatorId, parsed.data)

    if ('error' in result) {
      return fail(result.error)
    }

    const campaignRow = getMockCampaignRowById(campaignId)

    await notifyApplicationReceived({
      brandProfileId: getDevBrandProfileId(),
      campaignName: campaignRow?.name ?? 'Campaign',
      campaignId,
      applicationId: result.data.id,
      creatorName: 'Dev creator',
    })

    revalidatePath('/creator/my-campaigns')
    revalidatePath(`/creator/campaigns/${campaignId}`)
    revalidatePath(`/brand/campaigns/${campaignId}`)
    revalidatePath('/brand/notifications')
    return { data: result.data, error: null }
  }

  const supabase = await createClient()
  const { data: campaignMeta } = await supabase
    .from('campaigns')
    .select('name, brands!inner ( profile_id )')
    .eq('id', campaignId)
    .maybeSingle()

  const { data, error } = await supabase
    .from('campaign_applications')
    .insert({
      campaign_id: campaignId,
      creator_id: creatorResult.data.creatorId,
      pitch: parsed.data.pitch ?? null,
    })
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') {
      return fail('You have already applied to this campaign')
    }

    console.error('[applyToCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const brand = campaignMeta?.brands as { profile_id: string } | { profile_id: string }[]
  const brandProfileId = Array.isArray(brand) ? brand[0]?.profile_id : brand?.profile_id
  const session = await getSession()
  const creatorName = session.data?.profile.full_name ?? 'A creator'

  if (brandProfileId) {
    await notifyApplicationReceived({
      brandProfileId,
      campaignName: campaignMeta?.name ?? 'Campaign',
      campaignId,
      applicationId: data.id,
      creatorName,
    })
  }

  revalidatePath('/creator/my-campaigns')
  revalidatePath(`/creator/campaigns/${campaignId}`)
  revalidatePath(`/brand/campaigns/${campaignId}`)
  revalidatePath('/brand/notifications')

  return { data: toApplicationPayload(data as ApplicationRow), error: null }
}

export const listMyApplications = async (): Promise<
  ActionSuccess<MyApplicationItem[]> | ActionError
> => {
  const creatorResult = await requireCreator()

  if (creatorResult.error !== null) {
    return creatorResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockListMyApplications(creatorResult.data.creatorId), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaign_applications')
    .select(
      `
      *,
      campaigns!inner (
        id,
        name,
        description,
        objective,
        content_type_required,
        reward_type,
        reward_amount,
        reward_description,
        starts_at,
        ends_at,
        max_creators,
        brands!inner ( company_name )
      )
    `,
    )
    .eq('creator_id', creatorResult.data.creatorId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[listMyApplications]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const items: MyApplicationItem[] = (data ?? []).map((row) => {
    const campaign = row.campaigns as {
      id: string
      name: string
      description: string
      objective: string | null
      content_type_required: string
      reward_type: CampaignPayload['rewardType']
      reward_amount: number | null
      reward_description: string | null
      starts_at: string
      ends_at: string
      max_creators: number
      brands: { company_name: string } | { company_name: string }[]
    }

    const brand = campaign.brands
    const brandName = Array.isArray(brand) ? brand[0]?.company_name : brand.company_name

    return {
      ...toApplicationPayload(row as ApplicationRow),
      campaign: {
        id: campaign.id,
        name: campaign.name,
        description: campaign.description,
        objective: campaign.objective,
        contentTypeRequired: campaign.content_type_required,
        rewardType: campaign.reward_type,
        rewardAmount: campaign.reward_amount,
        rewardDescription: campaign.reward_description,
        startsAt: campaign.starts_at,
        endsAt: campaign.ends_at,
        maxCreators: campaign.max_creators,
        brandName: brandName ?? 'Brand',
      },
    }
  })

  return { data: items, error: null }
}

export const submitDeliverable = async (
  campaignId: string,
  input: SubmitDeliverableInput,
): Promise<ActionSuccess<ApplicationPayload> | ActionError> => {
  const parsed = submitDeliverableSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const creatorResult = await requireCreator()

  if (creatorResult.error !== null) {
    return creatorResult
  }

  if (isDevBypassEnabled()) {
    const result = mockSubmitDeliverable(
      campaignId,
      creatorResult.data.creatorId,
      parsed.data,
    )

    if ('error' in result) {
      return fail(result.error)
    }

    revalidatePath('/creator/my-campaigns')
    revalidatePath(`/brand/campaigns/${campaignId}`)
    return { data: result.data, error: null }
  }

  const supabase = await createClient()
  const { data: existing, error: fetchError } = await supabase
    .from('campaign_applications')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('creator_id', creatorResult.data.creatorId)
    .maybeSingle()

  if (fetchError || !existing) {
    return fail('Application not found')
  }

  if (existing.status !== 'accepted') {
    return fail('You can only submit deliverables for accepted applications')
  }

  const { data, error } = await supabase
    .from('campaign_applications')
    .update({
      submission_url: parsed.data.submissionUrl,
      submitted_at: new Date().toISOString(),
    })
    .eq('id', existing.id)
    .select('*')
    .single()

  if (error) {
    console.error('[submitDeliverable]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/creator/my-campaigns')
  revalidatePath(`/brand/campaigns/${campaignId}`)

  return { data: toApplicationPayload(data as ApplicationRow), error: null }
}

export const getCreatorEarnings = async (): Promise<
  ActionSuccess<CreatorEarnings> | ActionError
> => {
  const creatorResult = await requireCreator()

  if (creatorResult.error !== null) {
    return creatorResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockGetCreatorEarnings(creatorResult.data.creatorId), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaign_applications')
    .select(
      `
      id,
      reward_status,
      campaigns!inner ( name, reward_amount )
    `,
    )
    .eq('creator_id', creatorResult.data.creatorId)
    .eq('status', 'accepted')
    .not('reward_status', 'is', null)

  if (error) {
    console.error('[getCreatorEarnings]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  let pending = 0
  let approved = 0
  let paid = 0

  const items = (data ?? []).map((row) => {
    const campaignsJoin = row.campaigns as
      | { name: string; reward_amount: number | null }
      | { name: string; reward_amount: number | null }[]
    const campaign = Array.isArray(campaignsJoin) ? campaignsJoin[0] : campaignsJoin
    const amount = campaign?.reward_amount ?? 0

    if (row.reward_status === 'pending') pending += amount
    if (row.reward_status === 'approved') approved += amount
    if (row.reward_status === 'paid') paid += amount

    return {
      applicationId: row.id,
      campaignName: campaign?.name ?? 'Campaign',
      rewardAmount: campaign?.reward_amount ?? null,
      rewardStatus: row.reward_status as RewardStatus,
    }
  })

  return { data: { pending, approved, paid, items }, error: null }
}

export const listCampaignApplications = async (
  campaignId: string,
): Promise<ActionSuccess<ApplicationPayload[]> | ActionError> => {
  const brandResult = await requireBrandForCampaign(campaignId)

  if (brandResult.error !== null) {
    return brandResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockListCampaignApplications(campaignId), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaign_applications')
    .select(
      `
      *,
      creators!inner (
        profiles!inner ( full_name )
      )
    `,
    )
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[listCampaignApplications]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const items: ApplicationPayload[] = (data ?? []).map((row) => {
    const creators = row.creators as {
      profiles: { full_name: string | null } | { full_name: string | null }[]
    }
    const profile = creators.profiles
    const fullName = Array.isArray(profile) ? profile[0]?.full_name : profile.full_name

    return {
      ...toApplicationPayload(row as ApplicationRow),
      creatorName: fullName ?? 'Creator',
    }
  })

  return { data: items, error: null }
}

export const reviewApplication = async (
  applicationId: string,
  input: ReviewApplicationInput,
): Promise<ActionSuccess<ApplicationPayload> | ActionError> => {
  const parsed = reviewApplicationSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  if (isDevBypassEnabled()) {
    const result = mockReviewApplication(applicationId, parsed.data)

    if ('error' in result) {
      return fail(result.error)
    }

    const campaignRow = getMockCampaignRowById(result.data.campaignId)

    await notifyApplicationReviewed({
      creatorProfileId: DEV_USER_ID,
      campaignName: campaignRow?.name ?? 'Campaign',
      campaignId: result.data.campaignId,
      applicationId: result.data.id,
      status: parsed.data.status,
    })

    revalidatePath(`/brand/campaigns/${result.data.campaignId}`)
    revalidatePath('/creator/my-campaigns')
    revalidatePath('/creator/notifications')
    return { data: result.data, error: null }
  }

  const supabase = await createClient()
  const { data: existing, error: fetchError } = await supabase
    .from('campaign_applications')
    .select(
      'id, campaign_id, creator_id, status, campaigns!inner ( brand_id, name ), creators!inner ( profile_id )',
    )
    .eq('id', applicationId)
    .maybeSingle()

  if (fetchError || !existing) {
    return fail('Application not found')
  }

  const campaign = firstJoined(
    existing.campaigns as { brand_id: string } | { brand_id: string }[],
  )
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  const { data: brand } = await supabase
    .from('brands')
    .select('id')
    .eq('profile_id', session.data.user.id)
    .maybeSingle()

  if (!brand || !campaign || brand.id !== campaign.brand_id) {
    return fail('You do not have access to this application')
  }

  if (existing.status !== 'pending') {
    return fail('This application has already been reviewed')
  }

  const { data, error } = await supabase
    .from('campaign_applications')
    .update({
      status: parsed.data.status,
      reviewed_at: new Date().toISOString(),
      reward_status: parsed.data.status === 'accepted' ? 'pending' : null,
    })
    .eq('id', applicationId)
    .select('*')
    .single()

  if (error) {
    console.error('[reviewApplication]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const campaignMeta = firstJoined(
    existing.campaigns as { brand_id: string; name: string } | { brand_id: string; name: string }[],
  )
  const creatorMeta = firstJoined(
    existing.creators as { profile_id: string } | { profile_id: string }[],
  )

  if (creatorMeta && campaignMeta) {
    await notifyApplicationReviewed({
      creatorProfileId: creatorMeta.profile_id,
      campaignName: campaignMeta.name,
      campaignId: existing.campaign_id,
      applicationId,
      status: parsed.data.status,
    })
  }

  revalidatePath(`/brand/campaigns/${existing.campaign_id}`)
  revalidatePath('/creator/my-campaigns')
  revalidatePath('/creator/notifications')

  return { data: toApplicationPayload(data as ApplicationRow), error: null }
}

export const updateApplicationRewardStatus = async (
  applicationId: string,
  input: UpdateRewardStatusInput,
): Promise<ActionSuccess<ApplicationPayload> | ActionError> => {
  const parsed = updateRewardStatusSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  if (isDevBypassEnabled()) {
    const result = mockUpdateApplicationRewardStatus(applicationId, parsed.data)

    if ('error' in result) {
      return fail(result.error)
    }

    revalidatePath(`/brand/campaigns/${result.data.campaignId}`)
    revalidatePath('/creator/earnings')
    return { data: result.data, error: null }
  }

  const supabase = await createClient()
  const { data: existing, error: fetchError } = await supabase
    .from('campaign_applications')
    .select('id, campaign_id, status, campaigns!inner ( brand_id )')
    .eq('id', applicationId)
    .maybeSingle()

  if (fetchError || !existing) {
    return fail('Application not found')
  }

  if (existing.status !== 'accepted') {
    return fail('Reward status can only be updated for accepted applications')
  }

  const campaign = firstJoined(
    existing.campaigns as { brand_id: string } | { brand_id: string }[],
  )
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  const { data: brand } = await supabase
    .from('brands')
    .select('id')
    .eq('profile_id', session.data.user.id)
    .maybeSingle()

  if (!brand || !campaign || brand.id !== campaign.brand_id) {
    return fail('You do not have access to this application')
  }

  const { data, error } = await supabase
    .from('campaign_applications')
    .update({ reward_status: parsed.data.rewardStatus })
    .eq('id', applicationId)
    .select('*')
    .single()

  if (error) {
    console.error('[updateApplicationRewardStatus]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath(`/brand/campaigns/${existing.campaign_id}`)
  revalidatePath('/creator/earnings')

  return { data: toApplicationPayload(data as ApplicationRow), error: null }
}
