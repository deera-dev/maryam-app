import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import { debtPaymentRules } from '@/shared/debts/debt-requests'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { OldDebtOutput } from './old-debt-rules'

type DebtRow = Database['public']['Functions']['get_opening_payable']['Returns'][number]
type EmptyColumn =
  'created_by_name' | 'voided_at' | 'voided_by_name' | 'void_reason' | 'own_void_until'

export async function recordOldDebts(
  client: AppClient,
  brandId: string,
  values: OldDebtOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_opening_payables', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function getOldDebt(client: AppClient, debtId: string) {
  const { data, error } = await client
    .rpc('get_opening_payable', { payable_id: debtId })
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const debt: Omit<DebtRow, EmptyColumn> & {
    [Column in EmptyColumn]: DebtRow[Column] | null
  } = data
  return { ...debt, payments: debtPaymentRules.parse(data.payments) }
}

export type OldDebtDetail = NonNullable<Awaited<ReturnType<typeof getOldDebt>>>

export type DebtCorrection = {
  document_number: string
  amount: number
  due_date: string
  reason: string
}

export async function correctOldDebt(
  client: AppClient,
  debtId: string,
  correction: DebtCorrection,
) {
  const { error } = await client.rpc('correct_opening_payable', {
    payable_id: debtId,
    ...correction,
  })
  if (error) throw error
}

export async function voidOldDebt(client: AppClient, debtId: string, reason: string) {
  const { error } = await client.rpc('void_opening_payable', {
    payable_id: debtId,
    reason,
  })
  if (error) throw error
}
