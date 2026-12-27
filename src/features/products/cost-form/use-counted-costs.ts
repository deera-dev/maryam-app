import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useSettled } from '@/shared/use-settled'
import { type ProductCosts, previewProductCosts, type TypedCosts } from '../cost-requests'
import { type CostsInput, dropUnused } from './cost-rules'
import { readTypedCosts } from './typed-costs'

export function useCountedCosts(modelId: string, typed: CostsInput, saved: ProductCosts) {
  const client = useClient()
  const content = useSettled(
    JSON.stringify(
      dropUnused({
        items: readTypedCosts(typed.items).items,
        known_cost: Number(typed.known_cost) || null,
        without_supplies: typed.without_supplies === 'yes',
        without_finishing: typed.without_finishing === 'yes',
      } satisfies TypedCosts),
    ),
  )
  const counted = useQuery({
    queryKey: ['product_costs', 'preview', modelId, content],
    queryFn: () => previewProductCosts(client, modelId, JSON.parse(content)),
    placeholderData: keepPreviousData,
  })
  return counted.data ?? saved
}
