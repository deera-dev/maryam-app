import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/list-screen'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']
type ModelFilter = 'dates' | 'cutters' | 'fabrics' | 'sizes' | 'statuses'
type ListedModel = Functions['list_product_models']['Returns'][number]
type ModelRow = Functions['get_product_model']['Returns'][number]
type EmptyColumn =
  | 'note'
  | 'created_by_name'
  | 'archived_at'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'

const resultRules = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    quantity: z.number(),
    sizes: z.array(z.object({ id: z.string(), name: z.string(), quantity: z.number() })),
  }),
)
const usageRules = z.array(
  z.object({
    id: z.string(),
    purchase_id: z.string(),
    code: z.string(),
    name: z.string(),
    detail: z.string(),
    unit: z.enum(['yard', 'panel']),
    quantity: z.number(),
    total_price: z.number().nullable(),
  }),
)

export type ProductModel = Omit<ModelRow, EmptyColumn | 'results' | 'usages'> & {
  [Column in EmptyColumn]: ModelRow[Column] | null
} & { results: z.infer<typeof resultRules>; usages: z.infer<typeof usageRules> }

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

export async function getProductModel(
  client: AppClient,
  modelId: string,
): Promise<ProductModel | null> {
  const { data, error } = await client
    .rpc('get_product_model', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return (
    data && {
      ...data,
      results: resultRules.parse(data.results),
      usages: usageRules.parse(data.usages),
    }
  )
}

export async function voidCutting(client: AppClient, modelId: string, reason: string) {
  const { error } = await client.rpc('void_cutting', {
    product_model_id: modelId,
    reason,
  })
  if (error) throw error
}

export async function archiveProductModel(
  client: AppClient,
  modelId: string,
  archived: boolean,
) {
  const { error } = await client.rpc('set_product_model_archived', {
    product_model_id: modelId,
    archived,
  })
  if (error) throw error
}
