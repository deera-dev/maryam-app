import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { CuttingRate } from '@/shared/cutting-rates'
import type { DraftKey } from '@/shared/drafts/draft-form'

type RateDayRow = Database['public']['Functions']['list_cutting_rates']['Returns'][number]
export type RateDay = Omit<RateDayRow, 'rates'> & { rates: CuttingRate[] }

const ratesRule = z.array(z.object({ spreads: z.number(), amount: z.number() }))

export async function listRateDays(
  client: AppClient,
  brandId: string,
): Promise<RateDay[]> {
  const { data, error } = await client.rpc('list_cutting_rates', { brand_id: brandId })
  if (error) throw error
  return data.map((day) => ({ ...day, rates: ratesRule.parse(day.rates) }))
}

export async function saveRates(
  client: AppClient,
  brandId: string,
  values: { effective_from: string; rates: CuttingRate[] },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_cutting_rates', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function correctRates(
  client: AppClient,
  brandId: string,
  day: string,
  correction: { new_start: string; rates: CuttingRate[]; reason: string },
) {
  const { error } = await client.rpc('correct_cutting_rates', {
    brand_id: brandId,
    effective_from: day,
    ...correction,
  })
  if (error) throw error
}

export async function cancelRates(client: AppClient, brandId: string, day: string) {
  const { error } = await client.rpc('cancel_cutting_rates', {
    brand_id: brandId,
    effective_from: day,
  })
  if (error) throw error
}
