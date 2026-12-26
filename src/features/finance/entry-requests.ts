import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { CashKind, CashSort } from './cash-requests'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']

type EntryRow = Functions['get_cash_entry']['Returns'][number]
type MissingKeys =
  | 'to_account_id'
  | 'to_account_name'
  | 'category_name'
  | 'note'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'
export type CashEntry = Omit<EntryRow, MissingKeys> & {
  [Key in MissingKeys]: EntryRow[Key] | null
}

export async function getCashEntry(
  client: AppClient,
  entryId: string,
): Promise<CashEntry | null> {
  const { data, error } = await client.rpc('get_cash_entry', { cash_entry_id: entryId })
  if (error) throw error
  return data[0] ?? null
}

export type EntryValues = {
  kind: CashKind
  cash_account_id: string
  cash_category_id: string
  amount: number
  occurred_on: string
  note: string
}

export async function recordEntry(
  client: AppClient,
  brandId: string,
  values: EntryValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_cash_entry', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export type TransferValues = {
  from_account_id: string
  to_account_id: string
  amount: number
  fee: number
  occurred_on: string
  note: string
}

export async function recordTransfer(
  client: AppClient,
  brandId: string,
  values: TransferValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_cash_transfer', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export type OpeningValues = {
  occurred_on: string
  balances: { cash_account_id: string; amount: number }[]
}

export async function recordOpenings(
  client: AppClient,
  brandId: string,
  values: OpeningValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_opening_balances', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function voidEntry(client: AppClient, entryId: string, reason: string) {
  const { error } = await client.rpc('void_cash_entry', {
    cash_entry_id: entryId,
    reason,
  })
  if (error) throw error
}

type TransferRow = Functions['list_cash_transfers']['Returns'][number]
export type CashTransfer = Omit<TransferRow, 'note' | 'voided_at'> & {
  note: string | null
  voided_at: string | null
}

export async function listTransfers(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<CashSort, 'from' | 'to' | 'statuses' | 'dates'>,
): Promise<CashTransfer[]> {
  const [occurred_from, occurred_until] = chosen.dates
  const { data, error } = await client.rpc('list_cash_transfers', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(occurred_from ? { occurred_from } : {}),
    ...(occurred_until ? { occurred_until } : {}),
    brand_id: brandId,
    only_from_ids: chosen.from,
    only_to_ids: chosen.to,
    only_statuses: chosen.statuses as Enums['purchase_status'][],
  })
  if (error) throw error
  return data
}
