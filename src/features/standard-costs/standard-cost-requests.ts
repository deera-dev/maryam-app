import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'

const standardCosts = z.object({
  lines: z.array(
    z.object({ name: z.string(), quantity: z.number(), unit_price: z.number() }),
  ),
  changed_on: z.string().nullable(),
  model_count: z.number(),
  final_count: z.number(),
})

export type StandardCosts = z.infer<typeof standardCosts>
export type StandardCost = StandardCosts['lines'][number]

export async function getStandardCosts(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('get_standard_costs', { brand_id: brandId })
  if (error) throw error
  return standardCosts.parse(data)
}

type TypedStandards = { lines: StandardCost[]; starts_on: string | null }

export async function saveStandardCosts(
  client: AppClient,
  brandId: string,
  { lines, starts_on }: TypedStandards,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_standard_costs', {
    brand_id: brandId,
    lines,
    ...(starts_on ? { starts_on } : {}),
    ...draft,
  })
  if (error) throw error
}
