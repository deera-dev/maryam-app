import type { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { orderRowRules } from './opened-order-rules'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Opened = Functions['get_sales_order']['Returns'][number]
type ListedOrder = Functions['list_sales_orders']['Returns'][number]
type EmptyColumn =
  | 'reseller_id'
  | 'region'
  | 'phone'
  | 'address'
  | 'note'
  | 'delivery_number'
  | 'courier'
  | 'tracking_number'
  | 'created_by_name'
  | 'packed_at'
  | 'packed_by_name'
  | 'sent_at'
  | 'sent_by_name'
  | 'received_at'
  | 'received_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_take_back_until'
  | 'own_void_until'
  | 'allowed_at'
  | 'allowed_by_name'

export type OrderStatusName = Enums['sales_order_status']
export type PaymentStatus = Enums['order_payment_status']
export type OrderFilter = 'kinds' | 'statuses' | 'payments' | 'regions' | 'dates'

type OrderParts = z.infer<typeof orderRowRules>

export type OrderedModel = OrderParts['models'][number]
export type OrderPayment = OrderParts['payments'][number]
export type Order = Omit<Opened, EmptyColumn | keyof OrderParts> & {
  [Column in EmptyColumn]: string | null
} & OrderParts
export type OrderRow = Omit<ListedOrder, 'region' | 'created_by_name'> & {
  region: string | null
  created_by_name: string | null
}

export async function listOrders(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['sales_order_sort'], OrderFilter>,
  reseller: { only_reseller_id?: string } = {},
): Promise<OrderRow[]> {
  const [ordered_from, ordered_until] = chosen.dates
  const { data, error } = await client.rpc('list_sales_orders', {
    ...page,
    ...reseller,
    ...(after_id ? { after_id } : {}),
    ...(ordered_from ? { ordered_from } : {}),
    ...(ordered_until ? { ordered_until } : {}),
    brand_id: brandId,
    only_kinds: chosen.kinds as Enums['sales_order_kind'][],
    only_statuses: chosen.statuses as OrderStatusName[],
    only_payments: chosen.payments as PaymentStatus[],
    only_regions: chosen.regions,
  })
  if (error) throw error
  return data
}

export async function getOrder(
  client: AppClient,
  orderId: string,
): Promise<Order | null> {
  const { data, error } = await client
    .rpc('get_sales_order', { sales_order_id: orderId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, ...orderRowRules.parse(data) }
}

export async function saveOrder(
  client: AppClient,
  order: Omit<Functions['save_sales_order']['Args'], 'draft_id' | 'editing_key'>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_sales_order', { ...order, ...draft })
  if (error) throw error
}

export async function moveOrder(
  client: AppClient,
  step: 'pack_sales_order' | 'receive_sales_order' | 'step_back_sales_order',
  orderId: string,
) {
  const { error } = await client.rpc(step, { sales_order_id: orderId })
  if (error) throw error
}

export async function sendOrder(
  client: AppClient,
  order: Functions['send_sales_order']['Args'],
) {
  const { error } = await client.rpc('send_sales_order', order)
  if (error) throw error
}

export async function takeOrderBack(client: AppClient, orderId: string, reason: string) {
  const { error } = await client.rpc('step_back_sales_order', {
    sales_order_id: orderId,
    reason,
  })
  if (error) throw error
}

export async function voidOrder(client: AppClient, orderId: string, reason: string) {
  const { error } = await client.rpc('void_sales_order', {
    sales_order_id: orderId,
    reason,
  })
  if (error) throw error
}
