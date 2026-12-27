import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { QuantitySort } from '@/shared/stock/movement-queries'
import type { Bundle } from './bundle-rules'

export type WageLevel = Database['public']['Enums']['wage_level']
type ModelRow = Database['public']['Functions']['get_model_to_sew']['Returns'][number]

type CutColor = { id: string; name: string; quantity: number; remaining: number }
export type CutSize = CutColor & { colors: CutColor[] }
export type ModelToSew = Omit<ModelRow, 'sizes' | 'wage_level' | 'own_wage'> & {
  sizes: CutSize[]
  wage_level: WageLevel | null
  own_wage: number | null
}

export type ModelToSewRow = Awaited<ReturnType<typeof listModelsToSew>>[number]

export async function listModelsToSew(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<QuantitySort, 'cards'>,
) {
  const { data, error } = await client.rpc('list_models_to_sew', {
    brand_id: brandId,
    ...page,
    only_uncarded: chosen.cards.includes('uncarded'),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function getModelToSew(client: AppClient, modelId: string) {
  const { data, error } = await client.rpc('get_model_to_sew', {
    product_model_id: modelId,
  })
  if (error) throw error
  return (data[0] ?? null) as unknown as ModelToSew | null
}

export async function issueCards(
  client: AppClient,
  modelId: string,
  values: { taken_on: string; wage_level: WageLevel; bundles: Bundle[] },
  draft: DraftKey,
) {
  const { bundles, ...card } = values
  const { error } = await client.rpc('issue_sewing_cards', {
    product_model_id: modelId,
    ...card,
    cards: bundles,
    ...draft,
  })
  if (error) throw error
}

export async function saveModelWage(
  client: AppClient,
  modelId: string,
  values: { level: WageLevel; own_wage: number | null; corrects_paid: boolean },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_model_wage', {
    product_model_id: modelId,
    level: values.level,
    own_wage: values.own_wage as number,
    corrects_paid: values.corrects_paid,
    ...draft,
  })
  if (error) throw error
}
