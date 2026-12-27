import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Opened = Functions['get_delivery_note']['Returns'][number]
type EmptyColumn =
  | 'to_address'
  | 'note'
  | 'created_by_name'
  | 'received_at'
  | 'received_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'
  | 'own_undo_until'
export type Settlement = Enums['difference_settlement']

const modelRules = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    period_label: z.string().nullable(),
    period_name: z.string(),
    sent: z.number(),
    items: z.array(
      z.object({
        id: z.string(),
        color_name: z.string(),
        size_id: z.string(),
        size_name: z.string(),
        sent: z.number(),
        received: z.number().nullable(),
        reason: z.enum(['lost', 'damaged', 'misrecorded', 'other']).nullable(),
        reason_note: z.string().nullable(),
        settlement: z.enum(['back_at_sender', 'accepted']).nullable(),
        settled_by_name: z.string().nullable(),
      }),
    ),
  }),
)

export type DeliveredModel = z.infer<typeof modelRules>[number]
export type DeliveredItem = DeliveredModel['items'][number]
export type Delivery = Omit<Opened, EmptyColumn | 'models'> & {
  [Column in EmptyColumn]: string | null
} & { models: DeliveredModel[] }
export type DeliveryRow = Omit<
  Functions['list_delivery_notes']['Returns'][number],
  'created_by_name'
> & { created_by_name: string | null }

export async function listDeliveries(
  client: AppClient,
  brandId: string,
  page: ListPage<Enums['quantity_sort'], 'dates' | 'from' | 'to' | 'statuses'>,
): Promise<DeliveryRow[]> {
  const { search, sort, chosen, after_id, page_size } = page
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_delivery_notes', {
    brand_id: brandId,
    search,
    sort,
    page_size,
    only_from_ids: chosen.from,
    only_to_ids: chosen.to,
    only_statuses: chosen.statuses as Enums['delivery_status'][],
    ...(from ? { sent_from: from } : {}),
    ...(until ? { sent_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function getDelivery(
  client: AppClient,
  deliveryId: string,
): Promise<Delivery | null> {
  const { data, error } = await client
    .rpc('get_delivery_note', { delivery_note_id: deliveryId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, models: modelRules.parse(data.models) }
}

export async function sendGoods(
  client: AppClient,
  goods: Omit<Functions['send_goods']['Args'], 'draft_id' | 'editing_key'>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('send_goods', { ...goods, ...draft })
  if (error) throw error
}

export async function receiveGoods(
  client: AppClient,
  deliveryId: string,
  received: Functions['receive_goods']['Args']['received'],
  draft: DraftKey,
) {
  const { error } = await client.rpc('receive_goods', {
    delivery_note_id: deliveryId,
    received,
    ...draft,
  })
  if (error) throw error
}

export async function settleDifference(
  client: AppClient,
  deliveryId: string,
  itemId: string,
  settlement: Settlement,
) {
  const { error } = await client.rpc('settle_delivery_difference', {
    delivery_note_id: deliveryId,
    product_item_id: itemId,
    settlement,
  })
  if (error) throw error
}

export async function undoReceipt(client: AppClient, deliveryId: string, reason: string) {
  const { error } = await client.rpc('undo_goods_receipt', {
    delivery_note_id: deliveryId,
    reason,
  })
  if (error) throw error
}

export async function voidDelivery(
  client: AppClient,
  deliveryId: string,
  reason: string,
) {
  const { error } = await client.rpc('void_delivery', {
    delivery_note_id: deliveryId,
    reason,
  })
  if (error) throw error
}
