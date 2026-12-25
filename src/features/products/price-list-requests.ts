import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { PriceListOutput } from './price-list-rules'

const priceListRules = z.object({
  sizes: z.array(z.object({ id: z.string(), name: z.string() })),
  models: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      period_label: z.string().nullable(),
      fabric_name: z.string(),
      sizes: z.array(
        z.object({ id: z.string(), name: z.string(), price: z.number().nullable() }),
      ),
    }),
  ),
})

export type PriceList = z.infer<typeof priceListRules>

export async function canEditPrices(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('can_edit_prices', { brand_id: brandId })
  if (error) throw error
  return data
}

export async function getPriceList(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('get_price_list', { brand_id: brandId })
  if (error) throw error
  return priceListRules.parse(data)
}

export async function savePriceList(
  client: AppClient,
  brandId: string,
  { prices }: PriceListOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_price_list', {
    brand_id: brandId,
    prices,
    ...draft,
  })
  if (error) throw error
}
