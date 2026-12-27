import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { CutFabricOutput } from './cut-fabric-rules'

const unfilledRules = z.object({
  cuts: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      period_label: z.string().nullable(),
      cut_on: z.string(),
      cutter_name: z.string(),
      fabric_name: z.string(),
      main_fabric_id: z.string(),
      combination_ids: z.array(z.string()),
      pieces: z.number(),
      is_handed_over: z.boolean(),
    }),
  ),
  stock: z.array(z.object({ colorway_id: z.string(), remaining: z.number() })),
})

export type UnfilledCuts = z.infer<typeof unfilledRules>

export async function listUnfilledCuts(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('list_unfilled_cuts', { brand_id: brandId })
  if (error) throw error
  return unfilledRules.parse(data)
}

export async function recordCutFabrics(
  client: AppClient,
  brandId: string,
  { cuts }: CutFabricOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_cut_fabrics', {
    brand_id: brandId,
    cuts,
    ...draft,
  })
  if (error) throw error
}
