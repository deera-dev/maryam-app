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
export type CostGap = Enums['cost_gap']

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
    known_cost: z.number().nullable(),
    without_supplies: z.boolean(),
    without_finishing: z.boolean(),
  })
  .nullable()

const fixedCosts = z.array(
  z.object({ id: z.string(), name: z.string(), amount: z.number() }),
)
const storeCosts = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    added: z.number(),
    unit_cost: z.number().nullable(),
  }),
)

type Optional =
  'unit_cost' | 'reject_loss' | 'fixed_cost' | 'production_cost' | 'cost_so_far'
type Parsed = Record<Optional | 'cutting_spreads' | 'cutting_rate', number | null> & {
  fixed_costs: z.infer<typeof fixedCosts>
  store_costs: z.infer<typeof storeCosts>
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
      fixed_costs: fixedCosts.parse(data.fixed_costs),
      store_costs: storeCosts.parse(data.store_costs),
      finishing_tasks: doneTasks.parse(data.finishing_tasks),
      reject_reasons: reasons.parse(data.reject_reasons),
      typed: typedCosts.parse(data.typed),
    }
  )
}

export type ListedCost = Omit<
  ListedRow,
  Optional | 'period_label' | 'photo_path' | 'store_costs'
> &
  Record<Optional, number | null> &
  Record<'period_label' | 'photo_path', string | null> &
  Pick<Parsed, 'store_costs'>

export async function listProductCosts(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<CostSort, 'statuses' | 'complete' | 'losses' | 'dates'>,
): Promise<ListedCost[]> {
  const [from, until] = chosen.dates
  const [loss, another] = chosen.losses
  const [complete, both] = chosen.complete
  const { data, error } = await client.rpc('list_product_costs', {
    ...page,
    brand_id: brandId,
    only_statuses: chosen.statuses as CostStatus[],
    ...(loss && !another ? { only_with_loss: loss === 'yes' } : {}),
    ...(complete && !both ? { only_complete: complete === 'yes' } : {}),
    ...(from ? { cut_from: from } : {}),
    ...(until ? { cut_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data.map((row) => ({ ...row, store_costs: storeCosts.parse(row.store_costs) }))
}

type TypedCosts = {
  basis: CostBasis
  lining_cost: number
  embroidery_cost: number
  note: string
  known_cost: number | null
  without_supplies: boolean
  without_finishing: boolean
}

export async function saveProductCosts(
  client: AppClient,
  modelId: string,
  { known_cost, ...costs }: TypedCosts,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_product_costs', {
    product_model_id: modelId,
    ...costs,
    ...(known_cost === null ? {} : { known_cost }),
    ...draft,
  })
  if (error) throw error
}
