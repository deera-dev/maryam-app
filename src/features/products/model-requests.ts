import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Functions = Database['public']['Functions']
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

export async function getOrderOfCut(client: AppClient, modelId: string) {
  const { data, error } = await client
    .from('product_models')
    .select('work_orders(id)')
    .eq('id', modelId)
    .maybeSingle()
  if (error) throw error
  return data?.work_orders?.id ?? null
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

export async function getProductModelCost(client: AppClient, modelId: string) {
  const { data, error } = await client
    .rpc('get_product_model_cost', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return data
}

export type ProductModelCost = NonNullable<
  Awaited<ReturnType<typeof getProductModelCost>>
>

export async function voidSupplyUsage(
  client: AppClient,
  usageId: string,
  reason: string,
) {
  const { error } = await client.rpc('void_supply_usage', {
    supply_usage_id: usageId,
    reason,
  })
  if (error) throw error
}
