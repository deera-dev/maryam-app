import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { addLines, saleLines } from './sale-lines'
import { type SalePlace, sellableItemsQuery } from './sellable-items'
import { readTypedGoods } from './typed-goods'

export function useGoodsTotal(content: string, place: SalePlace) {
  const client = useClient()
  const models = Object.entries(readTypedGoods(content))
  const items = useQueries({
    queries: models.map(([modelId]) => sellableItemsQuery(client, modelId, place)),
  })
  return addLines(
    models.flatMap(([, typed], index) => saleLines(typed, items[index]?.data ?? [])),
  )
}

export function useSaleLines() {
  const client = useClient()
  const queryClient = useQueryClient()

  return async function findLines(content: string, place: SalePlace) {
    const lines = await Promise.all(
      Object.entries(readTypedGoods(content)).map(async ([modelId, typed]) =>
        saleLines(
          typed,
          await queryClient.ensureQueryData(sellableItemsQuery(client, modelId, place)),
        ),
      ),
    )
    return lines.flat()
  }
}
