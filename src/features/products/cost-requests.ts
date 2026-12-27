import type { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { costJson, storeCosts } from './cost-shape'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type CostRow = Functions['get_product_costs']['Returns'][number]
type ListedRow = Functions['list_product_costs']['Returns'][number]

export type { CostPart } from './cost-shape'
export type CostStatus = Enums['cost_status']
export type CostSort = Enums['cost_sort']
export type CostGap = Enums['cost_gap']

type Optional =
  'unit_cost' | 'reject_loss' | 'fixed_cost' | 'production_cost' | 'cost_so_far'
type Parsed = Record<Optional | 'cutting_spreads' | 'cutting_rate', number | null> &
  z.infer<typeof costJson>
export type ProductCosts = Omit<CostRow, keyof Parsed> & Parsed
export type CostItem = Parsed['items'][number]

export async function getProductCosts(
  client: AppClient,
  modelId: string,
): Promise<ProductCosts | null> {
  const { data, error } = await client
    .rpc('get_product_costs', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, ...costJson.parse(data) }
}

export type TypedItem = Pick<
  CostItem,
  'part' | 'name' | 'quantity' | 'unit_price' | 'for_pieces'
> & { unit?: CostItem['unit'] }
export type TypedCosts = {
  items: TypedItem[]
  known_cost: number | null
  without_supplies: boolean
  without_finishing: boolean
}

export async function previewProductCosts(
  client: AppClient,
  modelId: string,
  { known_cost, ...costs }: TypedCosts,
): Promise<ProductCosts> {
  const { data, error } = await client.rpc('preview_product_costs', {
    product_model_id: modelId,
    ...costs,
    ...(known_cost === null ? {} : { known_cost }),
  })
  if (error) throw error
  const row = data as unknown as ProductCosts
  return { ...row, ...costJson.parse(row) }
}

export async function saveProductCosts(
  client: AppClient,
  modelId: string,
  { known_cost, ...costs }: TypedCosts & { note: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_product_costs', {
    product_model_id: modelId,
    ...costs,
    ...(known_cost === null ? {} : { known_cost }),
    ...draft,
  })
  if (error) throw error
}

export type ListedCost = Omit<
  ListedRow,
  Optional | 'period_label' | 'photo_path' | 'store_costs'
> &
  Record<Optional, number | null> &
  Record<'period_label' | 'photo_path', string | null> &
  Pick<Parsed, 'store_costs'>

export async function listProductCosts(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<CostSort, 'statuses' | 'complete' | 'losses' | 'dates'>,
): Promise<ListedCost[]> {
  const [from, until] = chosen.dates
  const [loss, another] = chosen.losses
  const [complete, both] = chosen.complete
  const { data, error } = await client.rpc('list_product_costs', {
    ...page,
    brand_id: brandId,
    only_statuses: chosen.statuses as CostStatus[],
    ...(loss && !another ? { only_with_loss: loss === 'yes' } : {}),
    ...(complete && !both ? { only_complete: complete === 'yes' } : {}),
    ...(from ? { cut_from: from } : {}),
    ...(until ? { cut_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data.map((row) => ({ ...row, store_costs: storeCosts.parse(row.store_costs) }))
}

export async function copyProductCosts(
  client: AppClient,
  fromId: string,
  toIds: string[],
) {
  const { data, error } = await client.rpc('copy_product_costs', {
    from_id: fromId,
    to_ids: toIds,
  })
  if (error) throw error
  return data
}
