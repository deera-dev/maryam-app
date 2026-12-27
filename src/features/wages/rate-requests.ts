import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'

export type RateOwner = { brandId: string; workshopId: string | null }
export type RateRow =
  Database['public']['Functions']['list_wage_rates']['Returns'][number]

export const ratesKey = ({ brandId, workshopId }: RateOwner) => [
  'wage_rates',
  brandId,
  workshopId ?? 'tailors',
]

const owned = ({ brandId, workshopId }: RateOwner) => ({
  brand_id: brandId,
  ...(workshopId ? { sewing_workshop_id: workshopId } : {}),
})

export async function listRates(client: AppClient, owner: RateOwner): Promise<RateRow[]> {
  const { data, error } = await client.rpc('list_wage_rates', owned(owner))
  if (error) throw error
  return data
}

export async function saveRates(
  client: AppClient,
  owner: RateOwner,
  values: { easy: number; medium: number; hard: number; effective_from: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_wage_rates', {
    ...owned(owner),
    ...values,
    ...draft,
  })
  if (error) throw error
}

export type RateCorrection = {
  easy: number
  medium: number
  hard: number
  new_start: string
  reason: string
}

export async function correctRates(
  client: AppClient,
  owner: RateOwner,
  day: string,
  correction: RateCorrection,
) {
  const { error } = await client.rpc('correct_wage_rates', {
    ...owned(owner),
    ...correction,
    effective_from: day,
  })
  if (error) throw error
}

export async function cancelRates(client: AppClient, owner: RateOwner, day: string) {
  const { error } = await client.rpc('cancel_wage_rates', {
    ...owned(owner),
    effective_from: day,
  })
  if (error) throw error
}
