import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type CostRow = Functions['get_product_costs']['Returns'][number]
type ListedRow = Functions['list_product_costs']['Returns'][number]

export type CostStatus = Enums['cost_status']
export type CostSort = Enums['cost_sort']
export type CostBasis = Enums['cost_basis']

const doneTasks = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    quantity: z.number(),
    amount: z.number(),
  }),
)
const reasons = z.array(
  z.object({ id: z.string(), name: z.string(), quantity: z.number() }),
)
const typedCosts = z
  .object({
    basis: z.enum(['per_piece', 'total']),
    lining_cost: z.number(),
    embroidery_cost: z.number(),
    note: z.string().nullable(),
  })
  .nullable()

type Parsed = {
  unit_cost: number | null
  reject_loss: number | null
  finishing_tasks: z.infer<typeof doneTasks>
  reject_reasons: z.infer<typeof reasons>
  typed: z.infer<typeof typedCosts>
}
export type ProductCosts = Omit<CostRow, keyof Parsed> & Parsed

export async function getProductCosts(
  client: AppClient,
  modelId: string,
): Promise<ProductCosts | null> {
  const { data, error } = await client
    .rpc('get_product_costs', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return (
    data && {
      ...data,
      finishing_tasks: doneTasks.parse(data.finishing_tasks),
      reject_reasons: reasons.parse(data.reject_reasons),
      typed: typedCosts.parse(data.typed),
    }
  )
}

type Optional = 'unit_cost' | 'reject_loss'
export type ListedCost = Omit<ListedRow, Optional | 'period_label' | 'photo_path'> &
  Record<Optional, number | null> &
  Record<'period_label' | 'photo_path', string | null>

export async function listProductCosts(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<CostSort, 'statuses' | 'losses' | 'dates'>,
): Promise<ListedCost[]> {
  const [from, until] = chosen.dates
  const [loss, another] = chosen.losses
  const { data, error } = await client.rpc('list_product_costs', {
    ...page,
    brand_id: brandId,
    only_statuses: chosen.statuses as CostStatus[],
    ...(loss && !another ? { only_with_loss: loss === 'yes' } : {}),
    ...(from ? { cut_from: from } : {}),
    ...(until ? { cut_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

type TypedCosts = {
  basis: CostBasis
  lining_cost: number
  embroidery_cost: number
  note: string
}

export async function saveProductCosts(
  client: AppClient,
  modelId: string,
  costs: TypedCosts,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_product_costs', {
    product_model_id: modelId,
    ...costs,
    ...draft,
  })
  if (error) throw error
}
