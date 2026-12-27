import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { EnteredCost } from './cost-rows'

const costedModels = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    period_label: z.string().nullable(),
    fabric_name: z.string(),
    is_total: z.boolean(),
    known_cost: z.number().nullable(),
    lining_cost: z.number(),
    embroidery_cost: z.number(),
    without_supplies: z.boolean(),
    without_finishing: z.boolean(),
    is_missing: z.boolean(),
  }),
)

export type CostedModel = z.infer<typeof costedModels>[number]

export async function getCostSheet(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('get_cost_sheet', { brand_id: brandId })
  if (error) throw error
  return costedModels.parse(data)
}

export async function saveCostSheet(
  client: AppClient,
  brandId: string,
  costs: EnteredCost[],
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_cost_sheet', {
    brand_id: brandId,
    costs,
    ...draft,
  })
  if (error) throw error
}
