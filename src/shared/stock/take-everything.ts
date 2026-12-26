import type { QueryClient } from '@tanstack/react-query'
import type { ModelItem } from './stock-queries'
import type { TypedPieces } from './typed-pieces'

export type ItemsQuery = { queryKey: string[]; queryFn: () => Promise<ModelItem[]> }

export function everythingLeft(items: { id: string; quantity: number }[]) {
  return Object.fromEntries(
    items
      .filter(({ quantity }) => quantity > 0)
      .map(({ id, quantity }) => [id, String(quantity)]),
  )
}

export async function takeEverything(
  queryClient: QueryClient,
  modelIds: string[],
  itemsQuery: (modelId: string) => ItemsQuery,
): Promise<TypedPieces> {
  const taken = await Promise.all(
    modelIds.map(async (modelId) => {
      const items = await queryClient.fetchQuery(itemsQuery(modelId))
      return [modelId, everythingLeft(items)] as const
    }),
  )
  return Object.fromEntries(taken)
}
