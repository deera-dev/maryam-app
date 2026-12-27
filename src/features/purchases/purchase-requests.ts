import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { CorrectionOutput } from './correction-rules'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']
type PurchaseRow = Functions['get_purchase']['Returns'][number]
type OpeningRow = Functions['list_opening_materials']['Returns'][number]
type EmptyColumn =
  | 'supplier_id'
  | 'supplier_name'
  | 'cash_account_name'
  | 'due_date'
  | 'total_price'
  | 'note'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'

const lineRules = z.array(
  z.object({
    id: z.string(),
    code: z.string().nullable(),
    name: z.string(),
    detail: z.string(),
    unit: z.string(),
    quantity: z.number(),
    used: z.number(),
    unit_price: z.number().nullable(),
    total_price: z.number().nullable(),
    is_unpriced: z.boolean(),
  }),
)

export type Purchase = Omit<PurchaseRow, EmptyColumn | 'lines'> & {
  [Column in EmptyColumn]: PurchaseRow[Column] | null
} & { lines: z.infer<typeof lineRules> }

export async function getPurchase(
  client: AppClient,
  purchaseId: string,
): Promise<Purchase | null> {
  const { data, error } = await client
    .rpc('get_purchase', { purchase_id: purchaseId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, lines: lineRules.parse(data.lines) }
}

export async function voidPurchase(
  client: AppClient,
  purchaseId: string,
  reason: string,
) {
  const { error } = await client.rpc('void_purchase', { purchase_id: purchaseId, reason })
  if (error) throw error
}

export async function correctPurchase(
  client: AppClient,
  purchaseId: string,
  { supplier_id, due_date, ...values }: CorrectionOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('correct_purchase', {
    purchase_id: purchaseId,
    ...values,
    ...(supplier_id ? { supplier_id } : {}),
    ...(due_date ? { due_date } : {}),
    ...draft,
  })
  if (error) throw error
}

export async function saveOpeningPrices(
  client: AppClient,
  purchaseId: string,
  prices: { lot_id: string; unit_price: number }[],
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_opening_prices', {
    purchase_id: purchaseId,
    prices,
    ...draft,
  })
  if (error) throw error
}

type OpeningNulls = 'total_price' | 'created_by_name' | 'voided_at'
export type Opening = Omit<OpeningRow, OpeningNulls> & {
  [Column in OpeningNulls]: OpeningRow[Column] | null
}
type OpeningPage = ListPage<Enums['purchase_sort'], 'dates' | 'prices' | 'statuses'>

export async function listOpenings(
  client: AppClient,
  brandId: string,
  kind: Enums['purchase_kind'],
  { chosen, after_id, ...page }: OpeningPage,
): Promise<Opening[]> {
  const [counted_from, counted_until] = chosen.dates
  const { data, error } = await client.rpc('list_opening_materials', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(counted_from ? { counted_from } : {}),
    ...(counted_until ? { counted_until } : {}),
    brand_id: brandId,
    kind,
    only_statuses: chosen.statuses as Enums['purchase_status'][],
    only_unpriced: chosen.prices.length > 0,
  })
  if (error) throw error
  return data
}
