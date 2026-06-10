'use server'

import { revalidatePath } from 'next/cache'

import { getSession } from '@/actions/auth'
import { isDevBypassEnabled } from '@/lib/dev/bypass'
import {
  DEV_BRAND_ID,
  DEV_USER_ID,
  mockCompleteCampaign,
  mockCreateCampaign,
  mockGetCampaign,
  mockListCampaigns,
  mockPublishCampaign,
  mockUnpublishCampaign,
  mockUpdateCampaign,
} from '@/lib/dev/mock-store'
import { createClient } from '@/lib/supabase/server'
import {
  createCampaignSchema,
  publishCampaignSchema,
  updateCampaignSchema,
  type CreateCampaignInput,
  type PublishCampaignInput,
  type UpdateCampaignInput,
} from '@/lib/validations/campaign'

export type CampaignRow = {
  id: string
  brand_id: string
  name: string
  description: string
  objective: string | null
  content_type_required: string
  reward_type: 'cash' | 'product' | 'voucher'
  reward_amount: number | null
  reward_description: string | null
  starts_at: string
  ends_at: string
  max_creators: number
  status: 'draft' | 'active' | 'completed'
  published_at: string | null
  deal_title: string | null
  deal_description: string | null
  claim_type: 'promo_code' | 'external_link' | null
  promo_code: string | null
  claim_url: string | null
  deal_expires_at: string | null
  created_at: string
  updated_at: string
}

export type CampaignPayload = {
  id: string
  name: string
  description: string
  objective: string | null
  contentTypeRequired: string
  rewardType: CampaignRow['reward_type']
  rewardAmount: number | null
  rewardDescription: string | null
  startsAt: string
  endsAt: string
  maxCreators: number
  status: CampaignRow['status']
  publishedAt: string | null
  dealTitle: string | null
  dealDescription: string | null
  claimType: CampaignRow['claim_type']
  promoCode: string | null
  claimUrl: string | null
  dealExpiresAt: string | null
  createdAt: string
  updatedAt: string
}

type ActionError = { data: null; error: string }
type ActionSuccess<T> = { data: T; error: null }

const fail = (message: string): ActionError => ({ data: null, error: message })

const toCampaignPayload = (row: CampaignRow): CampaignPayload => ({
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

const mapInputToRow = (
  input: CreateCampaignInput | UpdateCampaignInput,
): Record<string, unknown> => ({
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
})

const requireBrand = async (): Promise<
  ActionSuccess<{ userId: string; brandId: string }> | ActionError
> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  if (session.data.profile.role !== 'brand') {
    return fail('You do not have access to this area')
  }

  if (isDevBypassEnabled()) {
    return {
      data: { userId: DEV_USER_ID, brandId: DEV_BRAND_ID },
      error: null,
    }
  }

  const supabase = await createClient()
  const { data: brand, error } = await supabase
    .from('brands')
    .select('id')
    .eq('profile_id', session.data.user.id)
    .maybeSingle()

  if (error || !brand) {
    console.error('[requireBrand]', error?.message ?? 'no brand row')
    return fail('Brand profile not found')
  }

  return {
    data: { userId: session.data.user.id, brandId: brand.id },
    error: null,
  }
}

export const listBrandCampaigns = async (): Promise<
  ActionSuccess<CampaignPayload[]> | ActionError
> => {
  const brandResult = await requireBrand()

  if (brandResult.error !== null) {
    return brandResult
  }

  if (isDevBypassEnabled()) {
    return { data: mockListCampaigns(), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('brand_id', brandResult.data.brandId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[listBrandCampaigns]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  return {
    data: (data as CampaignRow[]).map(toCampaignPayload),
    error: null,
  }
}

export const getCampaign = async (
  campaignId: string,
): Promise<ActionSuccess<CampaignPayload> | ActionError> => {
  const brandResult = await requireBrand()

  if (brandResult.error !== null) {
    return brandResult
  }

  if (isDevBypassEnabled()) {
    const campaign = mockGetCampaign(campaignId)

    if (!campaign) {
      return fail('Campaign not found')
    }

    return { data: campaign, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('id', campaignId)
    .eq('brand_id', brandResult.data.brandId)
    .maybeSingle()

  if (error) {
    console.error('[getCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  if (!data) {
    return fail('Campaign not found')
  }

  return { data: toCampaignPayload(data as CampaignRow), error: null }
}

export const createCampaign = async (
  input: CreateCampaignInput,
): Promise<ActionSuccess<CampaignPayload> | ActionError> => {
  const parsed = createCampaignSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const brandResult = await requireBrand()

  if (brandResult.error !== null) {
    return brandResult
  }

  if (isDevBypassEnabled()) {
    const data = mockCreateCampaign(parsed.data)
    revalidatePath('/brand/campaigns')
    return { data, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      brand_id: brandResult.data.brandId,
      status: 'draft',
      ...mapInputToRow(parsed.data),
    })
    .select('*')
    .single()

  if (error) {
    console.error('[createCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/brand/campaigns')

  return { data: toCampaignPayload(data as CampaignRow), error: null }
}

export const updateCampaign = async (
  campaignId: string,
  input: UpdateCampaignInput,
): Promise<ActionSuccess<CampaignPayload> | ActionError> => {
  const parsed = updateCampaignSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const existing = await getCampaign(campaignId)

  if (existing.error !== null) {
    return existing
  }

  if (existing.data.status === 'completed') {
    return fail('Completed campaigns cannot be edited')
  }

  if (isDevBypassEnabled()) {
    const data = mockUpdateCampaign(campaignId, parsed.data)

    if (!data) {
      return fail('Campaign not found')
    }

    revalidatePath('/brand/campaigns')
    revalidatePath(`/brand/campaigns/${campaignId}`)
    return { data, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .update(mapInputToRow(parsed.data))
    .eq('id', campaignId)
    .select('*')
    .single()

  if (error) {
    console.error('[updateCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/brand/campaigns')
  revalidatePath(`/brand/campaigns/${campaignId}`)

  return { data: toCampaignPayload(data as CampaignRow), error: null }
}

export const publishCampaign = async (
  campaignId: string,
  input: PublishCampaignInput,
): Promise<ActionSuccess<CampaignPayload> | ActionError> => {
  const parsed = publishCampaignSchema.safeParse(input)

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const existing = await getCampaign(campaignId)

  if (existing.error !== null) {
    return existing
  }

  if (existing.data.status !== 'draft') {
    return fail('Only draft campaigns can be published')
  }

  if (
    parsed.data.claimType === 'promo_code' &&
    !parsed.data.promoCode?.trim()
  ) {
    return fail('Promo code is required for this claim type')
  }

  if (
    parsed.data.claimType === 'external_link' &&
    !parsed.data.claimUrl?.trim()
  ) {
    return fail('Claim URL is required for this claim type')
  }

  if (isDevBypassEnabled()) {
    const data = mockPublishCampaign(campaignId, parsed.data)

    if (!data) {
      return fail('Campaign not found')
    }

    revalidatePath('/brand/campaigns')
    revalidatePath(`/brand/campaigns/${campaignId}`)
    return { data, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .update({
      status: 'active',
      published_at: new Date().toISOString(),
      deal_title: parsed.data.dealTitle,
      deal_description: parsed.data.dealDescription,
      claim_type: parsed.data.claimType,
      promo_code:
        parsed.data.claimType === 'promo_code'
          ? parsed.data.promoCode ?? null
          : null,
      claim_url:
        parsed.data.claimType === 'external_link'
          ? parsed.data.claimUrl || null
          : null,
      deal_expires_at: parsed.data.dealExpiresAt ?? null,
    })
    .eq('id', campaignId)
    .select('*')
    .single()

  if (error) {
    console.error('[publishCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/brand/campaigns')
  revalidatePath(`/brand/campaigns/${campaignId}`)

  return { data: toCampaignPayload(data as CampaignRow), error: null }
}

export const unpublishCampaign = async (
  campaignId: string,
): Promise<ActionSuccess<CampaignPayload> | ActionError> => {
  const existing = await getCampaign(campaignId)

  if (existing.error !== null) {
    return existing
  }

  if (existing.data.status !== 'active') {
    return fail('Only active campaigns can be unpublished')
  }

  if (isDevBypassEnabled()) {
    const data = mockUnpublishCampaign(campaignId)

    if (!data) {
      return fail('Campaign not found')
    }

    revalidatePath('/brand/campaigns')
    revalidatePath(`/brand/campaigns/${campaignId}`)
    return { data, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .update({
      status: 'draft',
      published_at: null,
    })
    .eq('id', campaignId)
    .select('*')
    .single()

  if (error) {
    console.error('[unpublishCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/brand/campaigns')
  revalidatePath(`/brand/campaigns/${campaignId}`)

  return { data: toCampaignPayload(data as CampaignRow), error: null }
}

export const completeCampaign = async (
  campaignId: string,
): Promise<ActionSuccess<CampaignPayload> | ActionError> => {
  const existing = await getCampaign(campaignId)

  if (existing.error !== null) {
    return existing
  }

  if (existing.data.status !== 'active') {
    return fail('Only active campaigns can be completed')
  }

  if (isDevBypassEnabled()) {
    const data = mockCompleteCampaign(campaignId)

    if (!data) {
      return fail('Campaign not found')
    }

    revalidatePath('/brand/campaigns')
    revalidatePath(`/brand/campaigns/${campaignId}`)
    return { data, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .update({ status: 'completed' })
    .eq('id', campaignId)
    .select('*')
    .single()

  if (error) {
    console.error('[completeCampaign]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/brand/campaigns')
  revalidatePath(`/brand/campaigns/${campaignId}`)

  return { data: toCampaignPayload(data as CampaignRow), error: null }
}
