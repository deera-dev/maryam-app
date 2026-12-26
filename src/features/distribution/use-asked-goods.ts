import { useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { askedModels } from '@/shared/product-models/model-search'
import { modelItemsQuery } from '@/shared/stock/stock-queries'
import { takeEverything } from '@/shared/stock/take-everything'
import type { Route } from './use-likely-route'

export function useAskedGoods() {
  const client = useClient()
  const queryClient = useQueryClient()
  const asked = askedModels(useSearch({ strict: false }))

  const goodsAt = (originId: string) => (modelId: string) =>
    modelItemsQuery(client, modelId, originId)

  return {
    asked,
    goodsAt,
    async takeAsked({ from_location_id }: Route) {
      if (!from_location_id) return '{}'
      return JSON.stringify(
        await takeEverything(queryClient, asked, goodsAt(from_location_id)),
      )
    },
  }
}
