import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { ReturnedItem } from './return-rules'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Listed = Functions['list_sales_returns']['Returns'][number]
type Opened = Functions['get_sales_return']['Returns'][number]
type EmptyText =
  | 'location_address'
  | 'customer_name'
  | 'reason'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'

const lineRules = z.array(
  z.object({
    line_number: z.number(),
    code: z.string(),
    period_label: z.string(),
    size_name: z.string(),
    price: z.number(),
    quantity: z.number(),
    amount: z.number(),
    items: z.array(
      z.object({
        id: z.string(),
        color_name: z.string(),
        plain_color_name: z.string(),
        quantity: z.number(),
      }),
    ),
  }),
)

export type SalesReturn = Omit<Opened, EmptyText | 'lines'> & {
  [Column in EmptyText]: string | null
} & { lines: z.infer<typeof lineRules> }
export type ReturnRow = Omit<
  Listed,
  'customer_name' | 'created_by_name' | 'voided_at'
> & {
  customer_name: string | null
  created_by_name: string | null
  voided_at: string | null
}
export type ReturnFilter = 'dates' | 'stores' | 'staff' | 'statuses'

export async function listReturns(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['sale_sort'], ReturnFilter>,
): Promise<ReturnRow[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_sales_returns', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(from ? { returned_from: from } : {}),
    ...(until ? { returned_until: until } : {}),
    brand_id: brandId,
    only_location_ids: chosen.stores,
    only_staff_ids: chosen.staff,
    only_statuses: chosen.statuses as Enums['transaction_status'][],
  })
  if (error) throw error
  return data
}

export const returnKey = (returnId: string) => ['sales', 'sales_returns', returnId]

export async function getReturn(
  client: AppClient,
  returnId: string,
): Promise<SalesReturn | null> {
  const { data, error } = await client
    .rpc('get_sales_return', { sales_return_id: returnId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, lines: lineRules.parse(data.lines) }
}

export async function previewReturn(
  client: AppClient,
  saleId: string,
  items: ReturnedItem[],
) {
  const { data, error } = await client.rpc('preview_sales_return', {
    sale_id: saleId,
    items,
  })
  if (error) throw error
  return data
}

export async function recordReturn(
  client: AppClient,
  returned: Omit<
    Functions['record_sales_return']['Args'],
    'draft_id' | 'editing_key' | 'items'
  > & { items: ReturnedItem[] },
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_sales_return', { ...returned, ...draft })
  if (error) throw error
}

export async function voidReturn(client: AppClient, returnId: string, reason: string) {
  const { error } = await client.rpc('void_sales_return', {
    sales_return_id: returnId,
    reason,
  })
  if (error) throw error
}
