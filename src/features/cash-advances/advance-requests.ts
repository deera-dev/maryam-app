import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']
export type AdvanceKind = Enums['cash_advance_kind']
export type AdvanceStatus = Enums['cash_advance_status']
export type AdvanceSort = Enums['cash_advance_sort']

type Row = Functions['list_cash_advance_movements']['Returns'][number]
type MissingKeys =
  | 'document_number'
  | 'note'
  | 'cash_account_name'
  | 'wage_payment_id'
  | 'slip_number'
  | 'recorded_by_name'
  | 'voided_at'
  | 'void_reason'
export type AdvanceMovement = Omit<Row, MissingKeys> & {
  [Key in MissingKeys]: Row[Key] | null
}

type AdvancePage = {
  search: string
  sort: AdvanceSort
  statuses: AdvanceStatus[]
  dates?: string[]
  after_id: string | undefined
  page_size: number
}

export type AdvanceRow = Awaited<ReturnType<typeof listAdvances>>[number]

export async function listAdvances(
  client: AppClient,
  brandId: string,
  { after_id, statuses, dates = [], ...page }: AdvancePage,
) {
  const [moved_from, moved_until] = dates
  const { data, error } = await client.rpc('list_cash_advances', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: statuses,
    ...(moved_from ? { moved_from } : {}),
    ...(moved_until ? { moved_until } : {}),
  })
  if (error) throw error
  return data.map((row) => ({ ...row, id: row.worker_id }))
}

export async function getAdvance(client: AppClient, brandId: string, workerId: string) {
  const { data, error } = await client.rpc('get_cash_advance', {
    brand_id: brandId,
    worker_id: workerId,
  })
  if (error) throw error
  return data[0] ?? null
}

export async function listMovements(
  client: AppClient,
  brandId: string,
  workerId: string,
  { chosen, after_id, ...page }: ListPage<Enums['amount_sort'], 'kinds' | 'dates'>,
): Promise<AdvanceMovement[]> {
  const [occurred_from, occurred_until] = chosen.dates
  const { data, error } = await client.rpc('list_cash_advance_movements', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(occurred_from ? { occurred_from } : {}),
    ...(occurred_until ? { occurred_until } : {}),
    brand_id: brandId,
    worker_id: workerId,
    only_kinds: chosen.kinds as AdvanceKind[],
  })
  if (error) throw error
  return data
}

export type AdvanceValues = {
  worker_id: string
  kind: AdvanceKind
  amount: number
  occurred_on: string
  cash_account_id?: string
  note: string
}

export async function recordAdvance(
  client: AppClient,
  brandId: string,
  values: AdvanceValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_cash_advance', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function voidAdvance(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('void_cash_advance', {
    cash_advance_movement_id: id,
    reason,
  })
  if (error) throw error
}
