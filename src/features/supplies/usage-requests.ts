import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import { listKnownSupplies } from './buy-requests'
import type { UsageOutput } from './usage-rules'

export async function loadUsageChoices(client: AppClient, brandId: string) {
  const [supplies, models, stock] = await Promise.all([
    listKnownSupplies(client, brandId),
    client.rpc('list_models_for_supplies', { brand_id: brandId }),
    client.rpc('list_supplies_left', { brand_id: brandId }),
  ])
  if (models.error) throw models.error
  if (stock.error) throw stock.error
  return { supplies, models: models.data, stock: stock.data }
}

export type UsageChoices = Awaited<ReturnType<typeof loadUsageChoices>>

export async function recordModelSupplies(
  client: AppClient,
  ids: { brand_id: string; save_id: string },
  { used_on, note, rows }: UsageOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_model_supplies', {
    ...ids,
    used_on,
    note,
    usages: rows,
    ...draft,
  })
  if (error) throw error
}
