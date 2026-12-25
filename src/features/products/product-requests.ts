import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { photoBucket, photoFile } from '@/shared/product-models/product-photo'
import type { SmallerPhotos } from './shrink-photo'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']
type ListedProduct = Functions['list_products']['Returns'][number]
type OpenedProduct = Functions['get_product']['Returns'][number]

export type ProductFilter =
  | 'levels'
  | 'locations'
  | 'sizes'
  | 'colors'
  | 'gaps'
  | 'dates'
  | 'cutters'
  | 'fabrics'
  | 'statuses'

const priceRules = z.array(
  z.object({ id: z.string(), name: z.string(), price: z.number().nullable() }),
)
const placeRules = z.array(
  z.object({ id: z.string(), name: z.string(), quantity: z.number() }),
)

export type SizePrice = z.infer<typeof priceRules>[number]
type EmptyInList = 'period_label' | 'photo_path' | 'level' | 'quantity'
type EmptyOnPage = 'photo_path' | 'archived_at' | 'voided_at'

export type ProductRow = Omit<ListedProduct, EmptyInList | 'sizes' | 'places'> & {
  [Column in EmptyInList]: ListedProduct[Column] | null
} & { sizes: SizePrice[]; places: z.infer<typeof placeRules> }
export type Product = Omit<OpenedProduct, EmptyOnPage | 'prices'> & {
  [Column in EmptyOnPage]: string | null
} & { prices: SizePrice[] }

type Page = ListPage<Enums['product_sort'], ProductFilter>
type ProductsPage = Omit<Page, 'chosen'> & { chosen?: Partial<Page['chosen']> }

export async function listProducts(
  client: AppClient,
  brandId: string,
  { chosen = {}, after_id, ...page }: ProductsPage,
): Promise<ProductRow[]> {
  const pick = (filter: ProductFilter) => chosen[filter] ?? []
  const [cut_from, cut_until] = pick('dates')
  const { data, error } = await client.rpc('list_products', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(cut_from ? { cut_from } : {}),
    ...(cut_until ? { cut_until } : {}),
    brand_id: brandId,
    only_levels: pick('levels') as Enums['product_level'][],
    only_location_ids: pick('locations'),
    only_size_ids: pick('sizes'),
    only_color_ids: pick('colors'),
    only_gaps: pick('gaps') as Enums['product_gap'][],
    only_cutter_ids: pick('cutters'),
    only_fabric_ids: pick('fabrics'),
    only_statuses: pick('statuses') as Enums['product_model_status'][],
  })
  if (error) throw error
  return data.map((row) => ({
    ...row,
    sizes: priceRules.parse(row.sizes),
    places: placeRules.parse(row.places),
  }))
}

export async function getProduct(
  client: AppClient,
  modelId: string,
): Promise<Product | null> {
  const { data, error } = await client
    .rpc('get_product', { product_model_id: modelId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, prices: priceRules.parse(data.prices) }
}

type PhotoOwner = { brandId: string; modelId: string }

export async function changePhoto(
  client: AppClient,
  { brandId, modelId }: PhotoOwner,
  photos: SmallerPhotos,
) {
  const photoId = crypto.randomUUID()
  const files = client.storage.from(photoBucket)
  for (const width of ['large', 'small'] as const) {
    const path = photoFile(`${brandId}/${modelId}/${photoId}`, width)
    const { error } = await files.upload(path, photos[width], {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
    })
    if (error) throw error
  }
  await setPhoto(client, modelId, photoId)
}

export async function setPhoto(
  client: AppClient,
  modelId: string,
  photoId: string | null,
) {
  const { error } = await client.rpc('set_product_photo', {
    product_model_id: modelId,
    photo_id: photoId as string,
  })
  if (error) throw error
}

export async function copyDetails(client: AppClient, modelId: string, fromId: string) {
  const { error } = await client.rpc('copy_product_details', {
    product_model_id: modelId,
    from_product_model_id: fromId,
  })
  if (error) throw error
}

export async function savePrices(
  client: AppClient,
  modelId: string,
  prices: { size_id: string; price: number | null }[],
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_product_prices', {
    product_model_id: modelId,
    prices,
    ...draft,
  })
  if (error) throw error
}
