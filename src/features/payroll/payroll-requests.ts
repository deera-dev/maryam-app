import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Functions = Database['public']['Functions']
export type PayStatus = Database['public']['Enums']['pay_line_status']
export type PayrollSort = Database['public']['Enums']['payroll_sort']
export type PayItemKind = Database['public']['Enums']['pay_item_kind']

type Missing<Row, Keys extends keyof Row> = Omit<Row, Keys> & {
  [Key in Keys]: Row[Key] | null
}
type AccountKeys = 'account_provider' | 'account_number' | 'account_holder'

export type PayLine = { id: string } & Missing<
  Functions['list_payroll']['Returns'][number],
  AccountKeys | 'wage_payment_id' | 'document_number' | 'paid_on'
>
export type PayItem = Missing<
  Functions['list_pay_items']['Returns'][number],
  'title' | 'detail' | 'quantity' | 'unit_wage' | 'model_code' | 'size_name'
>
export type Slip = Missing<
  Functions['get_wage_payment']['Returns'][number],
  | AccountKeys
  | 'paid_on'
  | 'paid_by_name'
  | 'cash_account_name'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
>

type PayrollChoice = {
  search?: string
  sort?: PayrollSort
  statuses?: PayStatus[]
  workerId?: string
}

export async function listPayroll(
  client: AppClient,
  brandId: string,
  payday: string,
  { search = '', sort = 'name', statuses = [], workerId }: PayrollChoice = {},
): Promise<PayLine[]> {
  const { data, error } = await client.rpc('list_payroll', {
    brand_id: brandId,
    pays_on: payday,
    search,
    sort,
    only_statuses: statuses,
    ...(workerId ? { only_worker_id: workerId } : {}),
  })
  if (error) throw error
  return data.map((line) => ({ ...line, id: line.line_id }))
}

type ItemsOf = { workerId: string; payday: string; slipId?: string }

export async function listPayItems(
  client: AppClient,
  brandId: string,
  { workerId, payday, slipId }: ItemsOf,
): Promise<PayItem[]> {
  const { data, error } = await client.rpc('list_pay_items', {
    brand_id: brandId,
    worker_id: workerId,
    pays_on: payday,
    ...(slipId ? { wage_payment_id: slipId } : {}),
  })
  if (error) throw error
  return data
}

export async function getSlip(client: AppClient, id: string): Promise<Slip | null> {
  const { data, error } = await client.rpc('get_wage_payment', { wage_payment_id: id })
  if (error) throw error
  return data[0] ?? null
}

export async function planRepayment(
  client: AppClient,
  values: {
    brand_id: string
    worker_id: string
    pays_on: string
    amount: number
    is_confirmed?: boolean
  },
) {
  const { error } = await client.rpc('plan_repayment', values)
  if (error) throw error
}

export async function closePayroll(
  client: AppClient,
  values: { brand_id: string; pays_on: string; worker_ids?: string[] },
) {
  const { data, error } = await client.rpc('close_payroll', values)
  if (error) throw error
  return data
}

export async function payWages(
  client: AppClient,
  values: { wage_payment_ids: string[]; cash_account_id: string; paid_on: string },
) {
  const { error } = await client.rpc('pay_wages', values)
  if (error) throw error
}

export async function undoPaid(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('undo_wage_paid', { wage_payment_id: id, reason })
  if (error) throw error
}

export async function voidSlip(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('void_wage_payment', { wage_payment_id: id, reason })
  if (error) throw error
}
