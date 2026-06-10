'use server'

import { revalidatePath } from 'next/cache'

import { getSession } from '@/actions/auth'
import { awardPoints } from '@/actions/points'
import { isDevBypassEnabled } from '@/lib/dev/bypass'
import {
  mockGetDeal,
  mockListDeals,
  mockListSavedDeals,
  mockSaveDeal,
  mockUnsaveDeal,
} from '@/lib/dev/mock-deals'
import { createClient } from '@/lib/supabase/server'
import { dealSearchSchema, type DealSearchInput } from '@/lib/validations/deal'

export type DealPayload = {
  id: string
  campaignName: string
  brandName: string
  dealTitle: string
  dealDescription: string
  claimType: 'promo_code' | 'external_link'
  promoCode: string | null
  claimUrl: string | null
  dealExpiresAt: string | null
  publishedAt: string | null
  isSaved?: boolean
}

type CampaignDealRow = {
  id: string
  name: string
  deal_title: string | null
  deal_description: string | null
  claim_type: 'promo_code' | 'external_link' | null
  promo_code: string | null
  claim_url: string | null
  deal_expires_at: string | null
  published_at: string | null
  brands: { company_name: string } | { company_name: string }[]
}

type ActionError = { data: null; error: string }
type ActionSuccess<T> = { data: T; error: null }

const fail = (message: string): ActionError => ({ data: null, error: message })

const firstJoined = <T>(value: T | T[] | null | undefined): T | undefined =>
  Array.isArray(value) ? value[0] : value ?? undefined

const rowToDeal = (
  row: CampaignDealRow,
  isSaved = false,
): DealPayload => {
  const brand = firstJoined(row.brands)

  return {
    id: row.id,
    campaignName: row.name,
    brandName: brand?.company_name ?? 'Brand',
    dealTitle: row.deal_title ?? row.name,
    dealDescription: row.deal_description ?? '',
    claimType: row.claim_type ?? 'promo_code',
    promoCode: row.promo_code,
    claimUrl: row.claim_url,
    dealExpiresAt: row.deal_expires_at,
    publishedAt: row.published_at,
    isSaved,
  }
}

const requireEndUser = async (): Promise<
  ActionSuccess<{ userId: string }> | ActionError
> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  if (session.data.profile.role !== 'end_user') {
    return fail('You do not have access to this area')
  }

  return { data: { userId: session.data.user.id }, error: null }
}

const getSavedCampaignIds = async (userId: string): Promise<Set<string>> => {
  if (isDevBypassEnabled()) {
    return new Set(
      mockListSavedDeals(userId).map((deal) => deal.id),
    )
  }

  const supabase = await createClient()
  const { data } = await supabase
    .from('saved_deals')
    .select('campaign_id')
    .eq('profile_id', userId)

  return new Set((data ?? []).map((row) => row.campaign_id as string))
}

export const listDeals = async (
  filters?: DealSearchInput,
): Promise<ActionSuccess<DealPayload[]> | ActionError> => {
  const memberResult = await requireEndUser()

  if (memberResult.error !== null) {
    return memberResult
  }

  const parsed = dealSearchSchema.safeParse(filters ?? {})

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid filters')
  }

  const { userId } = memberResult.data
  const page = parsed.data.page ?? 1
  const pageSize = parsed.data.pageSize ?? 20
  const keyword = parsed.data.keyword?.trim()

  if (isDevBypassEnabled()) {
    return { data: mockListDeals(userId, parsed.data), error: null }
  }

  const supabase = await createClient()
  let query = supabase
    .from('campaigns')
    .select(
      `
      id,
      name,
      deal_title,
      deal_description,
      claim_type,
      promo_code,
      claim_url,
      deal_expires_at,
      published_at,
      brands!inner ( company_name )
    `,
    )
    .eq('status', 'active')
    .not('deal_title', 'is', null)
    .order('published_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (keyword) {
    query = query.or(
      `name.ilike.%${keyword}%,deal_title.ilike.%${keyword}%,deal_description.ilike.%${keyword}%`,
    )
  }

  const { data, error } = await query

  if (error) {
    console.error('[listDeals]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const savedIds = await getSavedCampaignIds(userId)

  return {
    data: (data as CampaignDealRow[]).map((row) =>
      rowToDeal(row, savedIds.has(row.id)),
    ),
    error: null,
  }
}

export const getDeal = async (
  campaignId: string,
  options?: { awardVisit?: boolean },
): Promise<ActionSuccess<DealPayload> | ActionError> => {
  const memberResult = await requireEndUser()

  if (memberResult.error !== null) {
    return memberResult
  }

  const { userId } = memberResult.data

  if (isDevBypassEnabled()) {
    const deal = mockGetDeal(userId, campaignId)

    if (!deal) {
      return fail('Deal not found')
    }

    if (options?.awardVisit !== false) {
      await awardPoints('visit_deal', campaignId)
      revalidatePath('/member/profile')
      revalidatePath('/member/dashboard')
    }

    return { data: deal, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('campaigns')
    .select(
      `
      id,
      name,
      deal_title,
      deal_description,
      claim_type,
      promo_code,
      claim_url,
      deal_expires_at,
      published_at,
      brands!inner ( company_name )
    `,
    )
    .eq('id', campaignId)
    .eq('status', 'active')
    .not('deal_title', 'is', null)
    .maybeSingle()

  if (error) {
    console.error('[getDeal]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  if (!data) {
    return fail('Deal not found')
  }

  const savedIds = await getSavedCampaignIds(userId)

  if (options?.awardVisit !== false) {
    await awardPoints('visit_deal', campaignId)
    revalidatePath('/member/profile')
    revalidatePath('/member/dashboard')
  }

  return {
    data: rowToDeal(data as CampaignDealRow, savedIds.has(campaignId)),
    error: null,
  }
}

export const saveDeal = async (
  campaignId: string,
): Promise<ActionSuccess<DealPayload> | ActionError> => {
  const memberResult = await requireEndUser()

  if (memberResult.error !== null) {
    return memberResult
  }

  const { userId } = memberResult.data

  if (isDevBypassEnabled()) {
    const result = mockSaveDeal(userId, campaignId)

    if ('error' in result) {
      return fail(result.error)
    }

    revalidatePath('/member/deals')
    revalidatePath('/member/saved')
    revalidatePath('/member/profile')
    revalidatePath('/member/dashboard')
    revalidatePath(`/member/deals/${campaignId}`)

    return { data: result.data, error: null }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('saved_deals').insert({
    profile_id: userId,
    campaign_id: campaignId,
  })

  if (error) {
    if (error.code === '23505') {
      return fail('Deal is already saved')
    }

    console.error('[saveDeal]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  await awardPoints('save_deal', campaignId)

  const dealResult = await getDeal(campaignId, { awardVisit: false })

  if (dealResult.error || !dealResult.data) {
    return fail(dealResult.error ?? 'Deal not found')
  }

  revalidatePath('/member/deals')
  revalidatePath('/member/saved')
  revalidatePath('/member/profile')
  revalidatePath('/member/dashboard')

  return { data: { ...dealResult.data, isSaved: true }, error: null }
}

export const unsaveDeal = async (
  campaignId: string,
): Promise<ActionSuccess<{ removed: true }> | ActionError> => {
  const memberResult = await requireEndUser()

  if (memberResult.error !== null) {
    return memberResult
  }

  const { userId } = memberResult.data

  if (isDevBypassEnabled()) {
    const result = mockUnsaveDeal(userId, campaignId)

    if (result && 'error' in result) {
      return fail(result.error)
    }

    revalidatePath('/member/deals')
    revalidatePath('/member/saved')
    revalidatePath(`/member/deals/${campaignId}`)

    return { data: { removed: true }, error: null }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('saved_deals')
    .delete()
    .eq('profile_id', userId)
    .eq('campaign_id', campaignId)

  if (error) {
    console.error('[unsaveDeal]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/member/deals')
  revalidatePath('/member/saved')
  revalidatePath(`/member/deals/${campaignId}`)

  return { data: { removed: true }, error: null }
}

export const listSavedDeals = async (): Promise<
  ActionSuccess<DealPayload[]> | ActionError
> => {
  const memberResult = await requireEndUser()

  if (memberResult.error !== null) {
    return memberResult
  }

  const { userId } = memberResult.data

  if (isDevBypassEnabled()) {
    return { data: mockListSavedDeals(userId), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('saved_deals')
    .select(
      `
      campaign_id,
      campaigns!inner (
        id,
        name,
        deal_title,
        deal_description,
        claim_type,
        promo_code,
        claim_url,
        deal_expires_at,
        published_at,
        brands!inner ( company_name )
      )
    `,
    )
    .eq('profile_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[listSavedDeals]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  const items: DealPayload[] = (data ?? []).map((row) => {
    const campaign = firstJoined(
      row.campaigns as CampaignDealRow | CampaignDealRow[],
    )

    if (!campaign) {
      throw new Error('Campaign missing for saved deal')
    }

    return rowToDeal(campaign, true)
  })

  return { data: items, error: null }
}
