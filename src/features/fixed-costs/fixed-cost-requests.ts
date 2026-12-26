import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { TypedCost } from './fixed-cost-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type SheetRow = Functions['get_fixed_costs']['Returns'][number]
type ListedRow = Functions['list_fixed_cost_sheets']['Returns'][number]
type EmptyColumn =
  'ends_on' | 'created_by_name' | 'voided_at' | 'voided_by_name' | 'void_reason'

export type SheetStatus = Enums['fixed_cost_sheet_status']
export type SheetSort = Enums['history_sort']

const costLines = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    location_id: z.string().nullable(),
    location_name: z.string().nullable(),
    yearly_total: z.number().nullable(),
    yearly_pieces: z.number().nullable(),
    amount: z.number(),
  }),
)
const addedStores = z.array(
  z.object({ id: z.string(), name: z.string(), added: z.number() }),
)

export type CostLine = z.infer<typeof costLines>[number]
export type AddedStore = z.infer<typeof addedStores>[number]
export type FixedCostSheet = Omit<SheetRow, EmptyColumn | 'lines' | 'stores'> & {
  [Column in EmptyColumn]: SheetRow[Column] | null
} & { lines: CostLine[] }

export async function getFixedCosts(
  client: AppClient,
  brandId: string,
  sheetId?: string,
): Promise<FixedCostSheet | null> {
  const { data, error } = await client
    .rpc('get_fixed_costs', {
      brand_id: brandId,
      ...(sheetId ? { fixed_cost_sheet_id: sheetId } : {}),
    })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, lines: costLines.parse(data.lines) }
}

export type ListedSheet = Omit<ListedRow, 'ends_on' | 'created_by_name'> &
  Record<'ends_on' | 'created_by_name', string | null>

export async function listSheets(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<SheetSort, 'statuses'>,
): Promise<ListedSheet[]> {
  const { data, error } = await client.rpc('list_fixed_cost_sheets', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as SheetStatus[],
  })
  if (error) throw error
  return data
}

export type TypedSheet = {
  starts_on: string
  rounding_step: number
  lines: TypedCost[]
}

export async function previewFixedCosts(
  client: AppClient,
  brandId: string,
  sheet: TypedSheet,
) {
  const { data, error } = await client
    .rpc('preview_fixed_costs', { brand_id: brandId, ...sheet })
    .single()
  if (error) throw error
  return {
    ...data,
    amounts: z.array(z.number().nullable()).parse(data.amounts),
    stores: addedStores.parse(data.stores),
  }
}

export async function saveFixedCosts(
  client: AppClient,
  brandId: string,
  sheet: TypedSheet & { is_confirmed: boolean },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_fixed_costs', {
    brand_id: brandId,
    ...sheet,
    ...draft,
  })
  if (error) throw error
}

export async function voidFixedCosts(client: AppClient, sheetId: string, reason: string) {
  const { error } = await client.rpc('void_fixed_cost_sheet', {
    fixed_cost_sheet_id: sheetId,
    reason,
  })
  if (error) throw error
}

export async function listStores(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('locations')
    .select('id, name')
    .eq('brand_id', brandId)
    .eq('kind', 'store')
    .is('archived_at', null)
    .order('name')
  if (error) throw error
  return data
}

export async function firstCutDay(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('product_models')
    .select('cut_on')
    .eq('brand_id', brandId)
    .is('voided_at', null)
    .not('cut_on', 'is', null)
    .order('cut_on')
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data?.cut_on ?? null
}
