import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { lineRules, type StockLine } from './stock-lines'

type Enums = Database['public']['Enums']
type ListedMovement =
  Database['public']['Functions']['list_stock_movements']['Returns'][number]
export type QuantitySort = Enums['quantity_sort']
type EmptyColumn = 'period_label' | 'document_number' | 'created_by_name'

export type StockMovement = Omit<ListedMovement, EmptyColumn | 'lines'> & {
  [Column in EmptyColumn]: string | null
} & { lines: StockLine[] }

export async function listStockMovements(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<QuantitySort, 'dates' | 'locations' | 'sources'>,
  model: { only_product_model_id?: string } = {},
): Promise<StockMovement[]> {
  const [moved_from, moved_until] = chosen.dates
  const { data, error } = await client.rpc('list_stock_movements', {
    ...page,
    ...model,
    ...(after_id ? { after_id } : {}),
    ...(moved_from ? { moved_from } : {}),
    ...(moved_until ? { moved_until } : {}),
    brand_id: brandId,
    only_location_ids: chosen.locations,
    only_sources: chosen.sources as Enums['stock_source'][],
  })
  if (error) throw error
  return data.map((row) => ({ ...row, lines: lineRules.parse(row.lines) }))
}
