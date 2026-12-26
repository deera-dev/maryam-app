import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']
export type DebtSort = Enums['payable_sort']
type DebtRow = Functions['list_payables']['Returns'][number]
export type Debt = Omit<DebtRow, 'purchase_id' | 'voided_at'> & {
  purchase_id: string | null
  voided_at: string | null
}

type DebtPage = ListPage<DebtSort, string>

export async function listDebts(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: DebtPage,
): Promise<Debt[]> {
  const [due_from, due_until] = chosen.dates ?? []
  const { data, error } = await client.rpc('list_payables', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(due_from ? { due_from } : {}),
    ...(due_until ? { due_until } : {}),
    brand_id: brandId,
    only_supplier_ids: chosen.suppliers ?? [],
    only_statuses: (chosen.statuses ?? []) as Enums['payable_status'][],
  })
  if (error) throw error
  return data
}

export const debtPaymentRules = z.array(
  z.object({
    id: z.string(),
    document_number: z.string(),
    paid_on: z.string(),
    amount: z.number(),
  }),
)

export type DebtPayment = z.infer<typeof debtPaymentRules>[number]

export async function getPurchaseDebt(client: AppClient, purchaseId: string) {
  const { data, error } = await client.rpc('get_purchase_debt', {
    purchase_id: purchaseId,
  })
  if (error) throw error
  const [debt] = data
  return debt ? { ...debt, payments: debtPaymentRules.parse(debt.payments) } : null
}
