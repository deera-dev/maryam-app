import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type StockHead = Database['public']['Functions']['get_product_stock']['Returns'][number]

const placeRules = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    quantity: z.number(),
    set_count: z.number(),
    sizes: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        quantity: z.number(),
        set_count: z.number(),
        colors: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            quantity: z.number(),
            is_missing: z.boolean(),
          }),
        ),
      }),
    ),
  }),
)

export type StockPlace = z.infer<typeof placeRules>[number]
type ProductStock = Omit<StockHead, 'places'> & { places: StockPlace[] }

export async function countInTransit(client: AppClient, modelId: string) {
  const { data, error } = await client.rpc('count_goods_in_transit', {
    product_model_id: modelId,
  })
  if (error) throw error
  return data
}

export async function getProductStock(
  client: AppClient,
  modelId: string,
): Promise<ProductStock | null> {
  const { data, error } = await client
    .rpc('get_product_stock', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, places: placeRules.parse(data.places) }
}
