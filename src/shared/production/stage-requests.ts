import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { ProductionStage } from './stages'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']

export type ProductionModel = Omit<
  Functions['list_production_models']['Returns'][number],
  'period_label'
> & { period_label: string | null }
export type JourneyStage = Omit<
  Functions['get_production_journey']['Returns'][number],
  'moved_at' | 'moved_by'
> & { moved_at: string | null; moved_by: string | null }

export async function listProductionModels(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['quantity_sort'], 'statuses'>,
): Promise<ProductionModel[]> {
  const { data, error } = await client.rpc('list_production_models', {
    ...page,
    brand_id: brandId,
    only_stages: chosen.statuses as ProductionStage[],
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function countStages(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('count_production_stages', {
    brand_id: brandId,
  })
  if (error) throw error
  return data
}

export async function getJourney(
  client: AppClient,
  modelId: string,
): Promise<JourneyStage[]> {
  const { data, error } = await client.rpc('get_production_journey', {
    product_model_id: modelId,
  })
  if (error) throw error
  return data
}
