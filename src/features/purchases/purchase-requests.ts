import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type PurchaseRow = Database['public']['Functions']['get_purchase']['Returns'][number]
type EmptyColumn =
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
    unit_price: z.number().nullable(),
    total_price: z.number().nullable(),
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
