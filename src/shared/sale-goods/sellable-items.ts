import { queryOptions } from '@tanstack/react-query'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type ListedItem =
  Database['public']['Functions']['list_sellable_items']['Returns'][number]

export type SellableItem = Omit<ListedItem, 'price'> & { price: number | null }
export type SalePlace = { locationId: string; orderId?: string | undefined }

export function sellableItemsQuery(
  client: AppClient,
  modelId: string,
  { locationId, orderId }: SalePlace,
) {
  return queryOptions({
    queryKey: ['stock', 'sellable', modelId, locationId, orderId ?? ''],
    queryFn: async (): Promise<SellableItem[]> => {
      const { data, error } = await client.rpc('list_sellable_items', {
        product_model_id: modelId,
        location_id: locationId,
        ...(orderId ? { sales_order_id: orderId } : {}),
      })
      if (error) throw error
      return data
    },
    enabled: locationId !== '',
  })
}

export function itemsLeft({ quantity, promised }: SellableItem) {
  return Math.max(quantity - promised, 0)
}

export function sizesOf(items: SellableItem[]) {
  const sizes = new Map(items.map((item) => [item.size_id, item]))
  return [...sizes.values()].map(({ size_id, size_name, price }) => ({
    id: size_id,
    name: size_name,
    price,
    items: items.filter((item) => item.size_id === size_id),
  }))
}
export type SellableSize = ReturnType<typeof sizesOf>[number]

export function colorsOf(items: SellableItem[]) {
  return [...new Set(items.map(({ color_name }) => color_name))].map((name) => ({
    name,
    items: items.filter((item) => item.color_name === name),
  }))
}
