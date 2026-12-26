import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { Bundle } from '../bundle-rules'
import type { WageLevel } from '../model-requests'

export type ModelToCard = {
  id: string
  code: string
  cut_on: string
  wage_level: WageLevel | null
  is_waiting: boolean
  sizes: { id: string; name: string; remaining: number }[]
}

export type ManyCards = {
  taken_on: string
  models: { product_model_id: string; wage_level: WageLevel; cards: Bundle[] }[]
}

export function modelsToCardQuery(client: AppClient, brandId: string) {
  return {
    queryKey: ['sewing_cards', 'models-to-card', brandId],
    queryFn: async () => {
      const { data, error } = await client.rpc('list_models_to_card', {
        brand_id: brandId,
      })
      if (error) throw error
      return data as unknown as ModelToCard[]
    },
  }
}

export async function issueManyCards(
  client: AppClient,
  brandId: string,
  { taken_on, models }: ManyCards,
  draft: DraftKey,
) {
  const { data, error } = await client.rpc('issue_cards_for_models', {
    brand_id: brandId,
    taken_on,
    models,
    ...draft,
  })
  if (error) throw error
  return data
}
