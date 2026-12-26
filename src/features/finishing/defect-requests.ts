import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type DefectRow = Functions['list_finishing_defects']['Returns'][number]
type Optional =
  | 'returned_on'
  | 'card_number'
  | 'maker_name'
  | 'note'
  | 'recorded_by_name'
  | 'void_reason'
type CardRow = Functions['list_finishing_cards']['Returns'][number]

export type DefectStatus = Enums['finishing_defect_status']
export type DefectSort = Enums['finishing_defect_sort']
export type FinishingDefect = Omit<DefectRow, Optional> & Record<Optional, string | null>
export type FinishingCard = Omit<CardRow, 'maker_code' | 'maker_name'> & {
  maker_code: string | null
  maker_name: string | null
}
export type DefectPage = ListPage<DefectSort, 'statuses' | 'reasons' | 'sizes' | 'dates'>

export async function listDefects(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: DefectPage,
  modelId?: string,
): Promise<FinishingDefect[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_finishing_defects', {
    ...page,
    brand_id: brandId,
    only_statuses: chosen.statuses as DefectStatus[],
    only_reason_ids: chosen.reasons,
    only_size_ids: chosen.sizes,
    ...(modelId ? { only_model_id: modelId } : {}),
    ...(from ? { found_from: from } : {}),
    ...(until ? { found_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function listCards(
  client: AppClient,
  modelId: string,
): Promise<FinishingCard[]> {
  const { data, error } = await client.rpc('list_finishing_cards', {
    product_model_id: modelId,
  })
  if (error) throw error
  return data
}

type RecordedDefects = {
  product_model_id: string
  found_on: string
  lines: {
    product_item_id: string
    outcome: 'repair' | 'rejected'
    reject_reason_id: string
    sewing_card_id: string | null
    quantity: number
  }[]
  note: string
}

export async function recordDefects(
  client: AppClient,
  defects: RecordedDefects,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_finishing_defects', {
    ...defects,
    ...draft,
  })
  if (error) throw error
}

export async function returnRepair(client: AppClient, id: string) {
  const { error } = await client.rpc('return_finishing_repair', {
    finishing_defect_id: id,
  })
  if (error) throw error
}

export async function voidDefect(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('void_finishing_defect', {
    finishing_defect_id: id,
    reason,
  })
  if (error) throw error
}
