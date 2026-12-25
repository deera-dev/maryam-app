import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
type ModelFilter = 'dates' | 'cutters' | 'fabrics' | 'sizes' | 'statuses'
type ListedModel =
  Database['public']['Functions']['list_product_models']['Returns'][number]

export type ProductModelRow = Omit<ListedModel, 'period_label' | 'unit_cost'> & {
  period_label: string | null
  unit_cost: number | null
}

export async function listProductModels(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['product_model_sort'], ModelFilter>,
): Promise<ProductModelRow[]> {
  const [cut_from, cut_until] = chosen.dates
  const { data, error } = await client.rpc('list_product_models', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(cut_from ? { cut_from } : {}),
    ...(cut_until ? { cut_until } : {}),
    brand_id: brandId,
    only_cutter_ids: chosen.cutters,
    only_fabric_ids: chosen.fabrics,
    only_size_ids: chosen.sizes,
    only_statuses: chosen.statuses as Enums['product_model_status'][],
  })
  if (error) throw error
  return data
}

export async function getModelCode(client: AppClient, modelId: string) {
  const { data, error } = await client
    .from('product_models')
    .select('id, code')
    .eq('id', modelId)
    .maybeSingle()
  if (error) throw error
  return data
}
