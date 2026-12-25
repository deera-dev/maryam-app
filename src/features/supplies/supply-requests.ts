import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { SupplyOutput } from './supply-rules'

export async function saveSupply(
  client: AppClient,
  ids: { brand_id: string; supply_id: string },
  { minimum_quantity, ...values }: SupplyOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_supply', {
    ...ids,
    ...values,
    ...(minimum_quantity === null ? {} : { minimum_quantity }),
    ...draft,
  })
  if (error) throw error
}

export async function archiveSupply(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_supply_archived', { supply_id: id, archived })
  if (error) throw error
}
