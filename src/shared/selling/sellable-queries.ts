import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Listed = Database['public']['Functions']['list_sellable_models']['Returns'][number]
export type SellableSort = Database['public']['Enums']['sellable_sort']

const sizeRules = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    price: z.number().nullable(),
    quantity: z.number(),
    set_count: z.number(),
    colors: z.array(z.object({ id: z.string(), name: z.string(), quantity: z.number() })),
  }),
)

export type SellableSize = z.infer<typeof sizeRules>[number]
export type SellableModel = Omit<Listed, 'period_label' | 'photo_path' | 'sizes'> & {
  period_label: string | null
  photo_path: string | null
  sizes: SellableSize[]
}
export type StorePlace = { brandId: string; locationId: string }

export async function listSellableModels(
  client: AppClient,
  { brandId, locationId }: StorePlace,
  { chosen, after_id, ...page }: ListPage<SellableSort, 'sizes' | 'colors'>,
): Promise<SellableModel[]> {
  const { data, error } = await client.rpc('list_sellable_models', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    location_id: locationId,
    only_size_ids: chosen.sizes,
    only_color_ids: chosen.colors,
  })
  if (error) throw error
  return data.map((model) => ({
    ...model,
    sizes: sizeRules.parse(model.sizes).filter(({ quantity }) => quantity > 0),
  }))
}

export async function getSellableModel(
  client: AppClient,
  place: StorePlace,
  { id, code }: { id: string; code: string },
): Promise<SellableModel | null> {
  const models = await listSellableModels(client, place, {
    search: code,
    sort: 'code',
    chosen: { sizes: [], colors: [] },
    after_id: undefined,
    page_size: 100,
  })
  return models.find((model) => model.id === id) ?? null
}
