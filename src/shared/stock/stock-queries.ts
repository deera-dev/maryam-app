import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Functions = Database['public']['Functions']
type ListedModel = Functions['list_stock_models']['Returns'][number]
type ListedItem = Functions['list_model_items']['Returns'][number]

export type StockModel = Omit<ListedModel, 'period_label'> & {
  period_label: string | null
}
export type ModelItem = Omit<ListedItem, 'colorway_id' | 'color_id'> & {
  colorway_id: string | null
  color_id: string | null
}

type ModelPage = {
  search: string
  after_id: string | undefined
  page_size: number
  in_stock_at?: string | undefined
}

export async function listStockModels(
  client: AppClient,
  brandId: string,
  { search, page_size, after_id, in_stock_at }: ModelPage,
): Promise<StockModel[]> {
  const { data, error } = await client.rpc('list_stock_models', {
    brand_id: brandId,
    search,
    page_size,
    ...(after_id ? { after_id } : {}),
    ...(in_stock_at ? { in_stock_at } : {}),
  })
  if (error) throw error
  return data
}

export async function listModelItems(
  client: AppClient,
  modelId: string,
  locationId?: string,
): Promise<ModelItem[]> {
  const { data, error } = await client.rpc('list_model_items', {
    product_model_id: modelId,
    ...(locationId ? { location_id: locationId } : {}),
  })
  if (error) throw error
  return data
}

export function modelItemsQuery(client: AppClient, modelId: string, locationId: string) {
  return {
    queryKey: ['stock', 'items', modelId, locationId],
    queryFn: () => listModelItems(client, modelId, locationId),
  }
}
