import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/list-screen'
import { lineRules, type StockLine } from '@/shared/stock/stock-lines'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']
type ListedStock = Functions['list_stock']['Returns'][number]
type StockHead = Functions['get_product_stock']['Returns'][number]
type ListedMovement = Functions['list_stock_movements']['Returns'][number]
type EmptyColumn = 'period_label' | 'document_number' | 'created_by_name'

const placeRules = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    quantity: z.number(),
    set_count: z.number(),
    sizes: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        quantity: z.number(),
        set_count: z.number(),
        colors: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            quantity: z.number(),
            is_missing: z.boolean(),
          }),
        ),
      }),
    ),
  }),
)

export type StockRow = Omit<ListedStock, 'period_label'> & { period_label: string | null }
export type StockPlace = z.infer<typeof placeRules>[number]
export type ProductStock = Omit<StockHead, 'places'> & { places: StockPlace[] }
export type StockMovement = Omit<ListedMovement, EmptyColumn | 'lines'> & {
  [Column in EmptyColumn]: string | null
} & { lines: StockLine[] }

export async function listStock(
  client: AppClient,
  brandId: string,
  page: ListPage<Enums['stock_sort'], 'locations' | 'sizes' | 'colors' | 'levels'>,
): Promise<StockRow[]> {
  const { search, sort, chosen, after_id, page_size } = page
  const { data, error } = await client.rpc('list_stock', {
    brand_id: brandId,
    search,
    sort,
    page_size,
    only_location_ids: chosen.locations,
    only_size_ids: chosen.sizes,
    only_color_ids: chosen.colors,
    only_levels: chosen.levels as Enums['stock_level'][],
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function countInTransit(client: AppClient, modelId: string) {
  const { data, error } = await client.rpc('count_goods_in_transit', {
    product_model_id: modelId,
  })
  if (error) throw error
  return data
}

export async function getProductStock(
  client: AppClient,
  modelId: string,
): Promise<ProductStock | null> {
  const { data, error } = await client
    .rpc('get_product_stock', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, places: placeRules.parse(data.places) }
}

export type MovementFilter = {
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
