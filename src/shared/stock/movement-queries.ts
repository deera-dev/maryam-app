import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import { lineRules, type StockLine } from './stock-lines'

type Enums = Database['public']['Enums']
type ListedMovement =
  Database['public']['Functions']['list_stock_movements']['Returns'][number]
type EmptyColumn = 'period_label' | 'document_number' | 'created_by_name'

export type StockMovement = Omit<ListedMovement, EmptyColumn | 'lines'> & {
  [Column in EmptyColumn]: string | null
} & { lines: StockLine[] }

type MovementFilter = {
  search?: string
  after_id: string | undefined
  page_size: number
  only_location_ids?: string[]
  only_sources?: Enums['stock_source'][]
  moved_from?: string
  moved_until?: string
  only_product_model_id?: string
}

export async function listStockMovements(
  client: AppClient,
  brandId: string,
  { after_id, ...filter }: MovementFilter,
): Promise<StockMovement[]> {
  const { data, error } = await client.rpc('list_stock_movements', {
    ...filter,
    brand_id: brandId,
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data.map((row) => ({ ...row, lines: lineRules.parse(row.lines) }))
}
