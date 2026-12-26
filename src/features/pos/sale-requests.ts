import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Opened = Functions['get_sale']['Returns'][number]
type EmptyText =
  | 'location_address'
  | 'customer_name'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'

const lineRules = z.array(
  z.object({
    line_number: z.number(),
    unit: z.enum(['color_set', 'single_piece']),
    code: z.string(),
    period_label: z.string(),
    size_name: z.string(),
    price: z.number(),
    listed_price: z.number().nullable(),
    quantity: z.number(),
    set_count: z.number().nullable(),
    amount: z.number(),
    items: z.array(
      z.object({
        id: z.string(),
        color_name: z.string(),
        plain_color_name: z.string(),
        quantity: z.number(),
        returned: z.number(),
      }),
    ),
  }),
)
const returnRules = z.array(
  z.object({
    id: z.string(),
    document_number: z.string(),
    total: z.number(),
    created_at: z.string(),
  }),
)

export type SaleLine = z.infer<typeof lineRules>[number]
export type PaymentMethod = Enums['payment_method']
export type Sale = Omit<
  Opened,
  EmptyText | 'cash_received' | 'change' | 'lines' | 'returns'
> & {
  [Column in EmptyText]: string | null
} & {
  cash_received: number | null
  change: number | null
  lines: SaleLine[]
  returns: z.infer<typeof returnRules>
}
export type SaleRow = Omit<
  Functions['list_sales']['Returns'][number],
  'customer_name' | 'created_by_name'
> & { customer_name: string | null; created_by_name: string | null }
export type SaleFilter = 'dates' | 'stores' | 'staff' | 'methods' | 'kinds' | 'statuses'

export async function listSales(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['sale_sort'], SaleFilter>,
): Promise<SaleRow[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_sales', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(from ? { sold_from: from } : {}),
    ...(until ? { sold_until: until } : {}),
    brand_id: brandId,
    only_location_ids: chosen.stores,
    only_staff_ids: chosen.staff,
    only_methods: chosen.methods as PaymentMethod[],
    only_units: chosen.kinds as Enums['sale_unit'][],
    only_statuses: chosen.statuses as Enums['sale_status'][],
  })
  if (error) throw error
  return data
}

export async function listSaleStaff(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('list_sale_staff', { brand_id: brandId })
  if (error) throw error
  return data
}

export const saleKey = (saleId: string) => ['sales', 'detail', saleId]

export async function getSale(client: AppClient, saleId: string): Promise<Sale | null> {
  const { data, error } = await client.rpc('get_sale', { sale_id: saleId }).maybeSingle()
  if (error) throw error
  return (
    data && {
      ...data,
      lines: lineRules.parse(data.lines),
      returns: returnRules.parse(data.returns),
    }
  )
}

export async function recordSale(
  client: AppClient,
  sale: Omit<Functions['record_sale']['Args'], 'draft_id' | 'editing_key'>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_sale', { ...sale, ...draft })
  if (error) throw error
}

export async function voidSale(client: AppClient, saleId: string, reason: string) {
  const { error } = await client.rpc('void_sale', { sale_id: saleId, reason })
  if (error) throw error
}
