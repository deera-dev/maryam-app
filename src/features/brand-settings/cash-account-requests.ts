import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
export type CashAccountKind = Enums['cash_account_kind']

export type CashAccountRow = Awaited<ReturnType<typeof listCashAccounts>>[number]

export async function listCashAccounts(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Enums['cash_account_sort'], 'kinds' | 'statuses'>,
) {
  const { data, error } = await client.rpc('list_cash_accounts', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_kinds: chosen.kinds as CashAccountKind[],
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getCashAccount(client: AppClient, cashAccountId: string) {
  const { data, error } = await client
    .from('cash_accounts')
    .select('id, name, kind, location_id, archived_at')
    .eq('id', cashAccountId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function loadDrawerStores(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('locations')
    .select('id, name')
    .eq('brand_id', brandId)
    .eq('kind', 'store')
    .order('name')
  if (error) throw error
  return data
}

export async function saveCashAccount(
  client: AppClient,
  ids: { brand_id: string; cash_account_id: string },
  {
    location_id,
    ...values
  }: { name: string; kind: CashAccountKind; location_id: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_cash_account', {
    ...ids,
    ...values,
    ...(location_id ? { location_id } : {}),
    ...draft,
  })
  if (error) throw error
}

export async function archiveCashAccount(
  client: AppClient,
  id: string,
  archived: boolean,
) {
  const { error } = await client.rpc('set_cash_account_archived', {
    cash_account_id: id,
    archived,
  })
  if (error) throw error
}
