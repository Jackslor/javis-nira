'use server'

import { getSession } from '@/actions/auth'
import { isDevBypassEnabled } from '@/lib/dev/bypass'
import { mockAwardPoints, type PointsAction } from '@/lib/dev/mock-deals'
import { createClient } from '@/lib/supabase/server'

type ActionError = { data: null; error: string }
type ActionSuccess<T> = { data: T; error: null }

const fail = (message: string): ActionError => ({ data: null, error: message })

export const awardPoints = async (
  action: PointsAction,
  referenceId?: string,
): Promise<ActionSuccess<{ balance: number }> | ActionError> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  if (session.data.profile.role !== 'end_user') {
    return fail('You do not have access to this area')
  }

  if (isDevBypassEnabled()) {
    const balance = mockAwardPoints(session.data.user.id, action, referenceId)
    return { data: { balance }, error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('award_points', {
    p_action: action,
    p_reference_id: referenceId ?? null,
  })

  if (error) {
    console.error('[awardPoints]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  return { data: { balance: data as number }, error: null }
}
