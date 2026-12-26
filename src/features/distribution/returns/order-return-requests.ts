import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { ReturnedOrderItem } from './return-rules'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Listed = Functions['list_order_returns']['Returns'][number]
type Opened = Functions['get_order_return']['Returns'][number]
type EmptyText =
  | 'refund_account_name'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'

const lineRules = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    period_label: z.string().nullable(),
    size_name: z.string(),
    price: z.number(),
    quantity: z.number(),
    amount: z.number(),
    items: z.array(
      z.object({ id: z.string(), color_name: z.string(), quantity: z.number() }),
    ),
  }),
)

export type OrderReturn = Omit<Opened, EmptyText | 'lines'> & {
  [Column in EmptyText]: string | null
} & { lines: z.infer<typeof lineRules> }
export type OrderReturnRow = Omit<Listed, 'created_by_name' | 'voided_at'> & {
  created_by_name: string | null
  voided_at: string | null
}
export type OrderReturnFilter = 'dates' | 'kinds' | 'places' | 'statuses'

export async function listOrderReturns(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['sale_sort'], OrderReturnFilter>,
): Promise<OrderReturnRow[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_order_returns', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(from ? { returned_from: from } : {}),
    ...(until ? { returned_until: until } : {}),
    brand_id: brandId,
    only_kinds: chosen.kinds as Enums['sales_order_kind'][],
    only_location_ids: chosen.places,
    only_statuses: chosen.statuses as Enums['transaction_status'][],
  })
  if (error) throw error
  return data
}

export async function getOrderReturn(
  client: AppClient,
  returnId: string,
): Promise<OrderReturn | null> {
  const { data, error } = await client
    .rpc('get_order_return', { order_return_id: returnId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, lines: lineRules.parse(data.lines) }
}

export async function voidOrderReturn(
  client: AppClient,
  returnId: string,
  reason: string,
) {
  const { error } = await client.rpc('void_order_return', {
    order_return_id: returnId,
    reason,
  })
  if (error) throw error
}

export async function previewOrderReturn(
  client: AppClient,
  orderId: string,
  items: ReturnedOrderItem[],
) {
  const { data, error } = await client
    .rpc('preview_order_return', { sales_order_id: orderId, items })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function recordOrderReturn(
  client: AppClient,
  returned: Omit<
    Functions['record_order_return']['Args'],
    'draft_id' | 'editing_key' | 'items'
  > & { items: ReturnedOrderItem[] },
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_order_return', { ...returned, ...draft })
  if (error) throw error
}
