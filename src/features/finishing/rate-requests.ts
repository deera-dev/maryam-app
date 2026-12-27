import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']

export type FinishingRate = Omit<
  Functions['list_finishing_rates']['Returns'][number],
  'amount' | 'product_model_id' | 'model_code'
> & { amount: number | null; product_model_id: string | null; model_code: string | null }

export async function listFinishingRates(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Enums['amount_sort'], 'tasks' | 'scopes' | 'age'>,
  modelId?: string,
): Promise<FinishingRate[]> {
  const { data, error } = await client.rpc('list_finishing_rates', {
    ...page,
    brand_id: brandId,
    only_task_ids: chosen.tasks,
    only_scopes: chosen.scopes as Enums['finishing_rate_scope'][],
    with_past: chosen.age.length > 0,
    ...(modelId ? { only_model_id: modelId } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function findModelRates(client: AppClient, brandId: string, model: string) {
  const rates = await listFinishingRates(
    client,
    brandId,
    {
      search: '',
      sort: 'name',
      chosen: { tasks: [], scopes: [], age: [] },
      after_id: undefined,
      page_size: 100,
    },
    model,
  )
  return new Map(
    rates
      .filter(({ is_upcoming }) => !is_upcoming)
      .map(({ finishing_task_id, amount }) => [finishing_task_id, amount]),
  )
}

type RateChange = {
  brandId: string
  modelId: string | null
  effective_from: string
  rates: { finishing_task_id: string; amount: number | null }[]
}

export async function saveFinishingRates(
  client: AppClient,
  { brandId, modelId, effective_from, rates }: RateChange,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_finishing_rates', {
    brand_id: brandId,
    effective_from,
    rates,
    ...(modelId ? { product_model_id: modelId } : {}),
    ...draft,
  })
  if (error) throw error
}

export async function correctFinishingRate(
  client: AppClient,
  id: string,
  correction: { new_start: string; amount: number | null; reason: string },
) {
  const { error } = await client.rpc('correct_finishing_rate', {
    finishing_rate_id: id,
    ...correction,
    amount: correction.amount as number,
  })
  if (error) throw error
}

export async function cancelFinishingRate(client: AppClient, id: string) {
  const { error } = await client.rpc('cancel_finishing_rate', { finishing_rate_id: id })
  if (error) throw error
}
