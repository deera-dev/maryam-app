import type { QueryClient } from '@tanstack/react-query'
import type { AppClient } from '@/lib/supabase'
import { modelItemsQuery } from '@/shared/stock/stock-queries'
import type { TypedPieces } from '@/shared/stock/typed-pieces'

export async function getReceivedBatch(client: AppClient, batchId: string) {
  const { data, error } = await client
    .from('finishing_batches')
    .select(
      'location_id, finishing_batch_items(product_item_id, received_quantity, product_items(product_model_id, product_models(code)))',
    )
    .eq('id', batchId)
    .maybeSingle()
  if (error) throw error
  return data
}

type ReceivedBatch = NonNullable<Awaited<ReturnType<typeof getReceivedBatch>>>

export async function findGoodsLeft(
  client: AppClient,
  queryClient: QueryClient,
  { location_id, finishing_batch_items: lines }: ReceivedBatch,
): Promise<TypedPieces> {
  const received = new Map(
    lines.map(({ product_item_id, received_quantity }) => [
      product_item_id,
      received_quantity ?? 0,
    ]),
  )
  const codes = new Map(
    lines.map(({ product_items: { product_model_id, product_models } }) => [
      product_model_id,
      product_models.code,
    ]),
  )
  const modelIds = [...codes.keys()].sort((a, b) =>
    (codes.get(a) ?? '').localeCompare(codes.get(b) ?? ''),
  )
  const filled = await Promise.all(
    modelIds.map(async (modelId) => {
      const items = await queryClient.fetchQuery(
        modelItemsQuery(client, modelId, location_id),
      )
      const pieces = items.flatMap(({ id, quantity }) => {
        const amount = Math.min(quantity, received.get(id) ?? 0)
        return amount > 0 ? [[id, String(amount)]] : []
      })
      return [modelId, Object.fromEntries(pieces)] as const
    }),
  )
  return Object.fromEntries(filled.filter(([, pieces]) => Object.keys(pieces).length > 0))
}
