import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { messages } from '@/shared/messages'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']

export type CashKind = Enums['cash_category_kind']
export type CashSort = Enums['amount_sort']
export type CashOrder = keyof typeof messages.cash.sorts
export type MoneySource = Enums['money_source']

type MovementRow = Functions['list_cash_movements']['Returns'][number]
type MissingKeys = 'other_account_name' | 'description' | 'recorded_by_name'
export type CashMovement = Omit<MovementRow, MissingKeys> & {
  [Key in MissingKeys]: MovementRow[Key] | null
}

export type CashFilter = 'accounts' | 'kinds' | 'categories' | 'dates'

export async function listCashMovements(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<CashSort, CashFilter>,
): Promise<CashMovement[]> {
  const [occurred_from, occurred_until] = chosen.dates
  const { data, error } = await client.rpc('list_cash_movements', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(occurred_from ? { occurred_from } : {}),
    ...(occurred_until ? { occurred_until } : {}),
    brand_id: brandId,
    only_account_ids: chosen.accounts,
    only_kinds: chosen.kinds as CashKind[],
    only_category_ids: chosen.categories,
  })
  if (error) throw error
  return data
}

type BalanceRow = Functions['get_cash_balances']['Returns'][number]
export type AccountBalance = Omit<BalanceRow, 'archived_at'> & {
  archived_at: string | null
}

export type Period = { from_day: string; until_day: string }

export async function getCashBalances(
  client: AppClient,
  brandId: string,
  period: Period,
): Promise<AccountBalance[]> {
  const { data, error } = await client.rpc('get_cash_balances', {
    brand_id: brandId,
    ...period,
  })
  if (error) throw error
  return data
}

export type CategoryTotal = Functions['get_cash_by_category']['Returns'][number]

export async function getCashByCategory(
  client: AppClient,
  brandId: string,
  period: Period,
) {
  const { data, error } = await client.rpc('get_cash_by_category', {
    brand_id: brandId,
    ...period,
  })
  if (error) throw error
  return data
}

export async function getCashDays(client: AppClient, brandId: string, period: Period) {
  const { data, error } = await client.rpc('get_cash_days', {
    brand_id: brandId,
    ...period,
  })
  if (error) throw error
  return data
}
