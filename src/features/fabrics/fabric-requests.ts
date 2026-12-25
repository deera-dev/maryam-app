import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { FabricOutput } from './fabric-rules'

export async function getFabricCapital(
  client: AppClient,
  brandId: string,
  fabricId: string,
) {
  const { data, error } = await client
    .rpc('get_fabric_capital', { brand_id: brandId, fabric_id: fabricId })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function suggestShortCode(client: AppClient, brandId: string, name: string) {
  const { data, error } = await client.rpc('suggest_short_code', {
    brand_id: brandId,
    name,
  })
  if (error) throw error
  return data as string | null
}

export async function saveFabric(
  client: AppClient,
  ids: { brand_id: string; fabric_id: string },
  values: FabricOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_fabric', { ...ids, ...values, ...draft })
  if (error) throw error
}

export async function archiveFabric(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_fabric_archived', { fabric_id: id, archived })
  if (error) throw error
}
