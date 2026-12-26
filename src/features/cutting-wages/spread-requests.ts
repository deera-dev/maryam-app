import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'

export type UnspreadCut =
  Database['public']['Functions']['list_cuts_without_spreads']['Returns'][number]
export type TypedSpread = { product_model_id: string; spreads: number }

export async function listUnspreadCuts(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('list_cuts_without_spreads', {
    brand_id: brandId,
  })
  if (error) throw error
  return data
}

export async function saveSpreads(
  client: AppClient,
  brandId: string,
  cuts: TypedSpread[],
  draft: DraftKey,
) {
  const { error } = await client.rpc('set_cutting_spreads', {
    brand_id: brandId,
    cuts,
    ...draft,
  })
  if (error) throw error
}
