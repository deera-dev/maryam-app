import type { Database, Json } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { SalaryLineKind } from './salary-requests'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']

export type SalaryPayment = {
  month: string
  payments: { staff_id: string; repayment: number }[]
  cash_account_id: string
  paid_on: string
  expected_total: number
}

export async function paySalaries(
  client: AppClient,
  brandId: string,
  { payments, ...payment }: SalaryPayment,
) {
  const { error } = await client.rpc('pay_salaries', {
    brand_id: brandId,
    ...payment,
    payments: payments as Json,
  })
  if (error) throw error
}

export type SlipLine = {
  id: string
  kind: SalaryLineKind
  label: string | null
  amount: number
}

type SlipRow = Functions['get_salary_payment']['Returns'][number]
type MissingKeys =
  'cash_account_name' | 'created_by_name' | 'voided_at' | 'voided_by_name' | 'void_reason'
export type SalarySlip = Omit<SlipRow, MissingKeys | 'lines'> & {
  [Key in MissingKeys]: SlipRow[Key] | null
} & { lines: SlipLine[] }

export async function getSlip(
  client: AppClient,
  slipId: string,
): Promise<SalarySlip | null> {
  const { data, error } = await client
    .rpc('get_salary_payment', { salary_payment_id: slipId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, lines: data.lines as unknown as SlipLine[] }
}

type ListedRow = Functions['list_salary_payments']['Returns'][number]
export type ListedSlip = Omit<ListedRow, 'voided_at'> & { voided_at: string | null }

export async function listSlips(
  client: AppClient,
  brandId: string,
  staffId: string,
  { chosen, after_id, ...page }: ListPage<Enums['amount_sort'], 'statuses'>,
): Promise<ListedSlip[]> {
  const { data, error } = await client.rpc('list_salary_payments', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    staff_id: staffId,
    only_statuses: chosen.statuses as Enums['transaction_status'][],
  })
  if (error) throw error
  return data
}

export async function voidSlip(client: AppClient, slipId: string, reason: string) {
  const { error } = await client.rpc('void_salary_payment', {
    salary_payment_id: slipId,
    reason,
  })
  if (error) throw error
}
