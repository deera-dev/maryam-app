import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ModelItem } from '@/shared/stock/stock-queries'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']

const itemRules = z.array(
  z.object({
    id: z.string(),
    color_name: z.string(),
    size_id: z.string(),
    size_name: z.string(),
    cut: z.number(),
    arrived: z.number(),
    remaining: z.number(),
    in_repair: z.number(),
    rejected: z.number(),
    on_its_way: z.number(),
    received: z.number(),
  }),
)
const taskRules = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    done: z.number(),
    rate: z.number().nullable(),
  }),
)

export type FinishingItem = z.infer<typeof itemRules>[number]
export type FinishingModelTask = z.infer<typeof taskRules>[number]
export type FinishingStage = Enums['finishing_stage']
export type FinishingModel = Omit<
  Functions['get_finishing_model']['Returns'][number],
  'items' | 'tasks' | 'photo_path'
> & { photo_path: string | null; items: FinishingItem[]; tasks: FinishingModelTask[] }
export type FinishingModelRow = Omit<
  Functions['list_finishing_models']['Returns'][number],
  'tasks' | 'photo_path' | 'period_label'
> & { photo_path: string | null; period_label: string | null }

type ModelPage = {
  search: string
  sort?: Enums['quantity_sort']
  stages?: FinishingStage[]
  dates?: string[]
  after_id: string | undefined
  page_size: number
}

export async function listFinishingModels(
  client: AppClient,
  brandId: string,
  { stages = [], dates = [], after_id, ...page }: ModelPage,
): Promise<FinishingModelRow[]> {
  const [from, until] = dates
  const { data, error } = await client.rpc('list_finishing_models', {
    ...page,
    brand_id: brandId,
    only_stages: stages,
    ...(from ? { arrived_from: from } : {}),
    ...(until ? { arrived_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function getFinishingModel(
  client: AppClient,
  modelId: string,
): Promise<FinishingModel | null> {
  const { data, error } = await client
    .rpc('get_finishing_model', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return (
    data && {
      ...data,
      items: itemRules.parse(data.items ?? []),
      tasks: taskRules.parse(data.tasks ?? []),
    }
  )
}

export async function listGoodsLeft(
  client: AppClient,
  modelId: string,
): Promise<ModelItem[]> {
  const model = await getFinishingModel(client, modelId)
  return (model?.items ?? []).map(
    ({ id, color_name, size_id, size_name, remaining }) => ({
      id,
      color_name,
      size_id,
      size_name,
      quantity: remaining,
      colorway_id: null,
      color_id: null,
    }),
  )
}
