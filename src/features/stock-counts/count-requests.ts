import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Opened = Functions['get_stock_count']['Returns'][number]
type EmptyColumn =
  | 'note'
  | 'created_by_name'
  | 'finished_at'
  | 'finished_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'

const modelRules = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    period_label: z.string().nullable(),
    counted: z.number(),
    difference: z.number(),
    items: z.array(
      z.object({
        id: z.string(),
        color_name: z.string(),
        size_id: z.string(),
        size_name: z.string(),
        recorded: z.number(),
        counted: z.number(),
        reason: z.enum(['lost', 'damaged', 'misrecorded', 'other']).nullable(),
        reason_note: z.string().nullable(),
      }),
    ),
  }),
)

export type CountedModel = z.infer<typeof modelRules>[number]
export type CountedItem = CountedModel['items'][number]
export type StockCount = Omit<Opened, EmptyColumn | 'models'> & {
  [Column in EmptyColumn]: string | null
} & { models: CountedModel[] }
export type StockCountRow = Omit<
  Functions['list_stock_counts']['Returns'][number],
  'created_by_name'
> & { created_by_name: string | null }

export async function listStockCounts(
  client: AppClient,
  brandId: string,
  page: ListPage<
    Enums['stock_count_sort'],
    'dates' | 'locations' | 'statuses' | 'difference'
  >,
): Promise<StockCountRow[]> {
  const { search, sort, chosen, after_id, page_size } = page
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_stock_counts', {
    brand_id: brandId,
    search,
    sort,
    page_size,
    only_location_ids: chosen.locations,
    only_statuses: chosen.statuses as Enums['stock_count_status'][],
    only_with_difference: chosen.difference.length > 0,
    ...(from ? { started_from: from } : {}),
    ...(until ? { started_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function getStockCount(
  client: AppClient,
  countId: string,
): Promise<StockCount | null> {
  const { data, error } = await client
    .rpc('get_stock_count', { stock_count_id: countId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, models: modelRules.parse(data.models) }
}

export async function startStockCount(
  client: AppClient,
  count: { brand_id: string; stock_count_id: string; location_id: string; note: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('start_stock_count', { ...count, ...draft })
  if (error) throw error
}

export async function saveCountedModel(
  client: AppClient,
  counted: Pick<
    Functions['save_counted_model']['Args'],
    'stock_count_id' | 'product_model_id' | 'pieces'
  >,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_counted_model', { ...counted, ...draft })
  if (error) throw error
}

export async function removeCountedModel(
  client: AppClient,
  countId: string,
  modelId: string,
) {
  const { error } = await client.rpc('remove_counted_model', {
    stock_count_id: countId,
    product_model_id: modelId,
  })
  if (error) throw error
}

export async function finishStockCount(
  client: AppClient,
  countId: string,
  reasons: Functions['finish_stock_count']['Args']['reasons'],
  draft: DraftKey,
) {
  const { error } = await client.rpc('finish_stock_count', {
    stock_count_id: countId,
    reasons,
    ...draft,
  })
  if (error) throw error
}

export async function voidStockCount(client: AppClient, countId: string, reason: string) {
  const { error } = await client.rpc('void_stock_count', {
    stock_count_id: countId,
    reason,
  })
  if (error) throw error
}
