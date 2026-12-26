import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
export type LocationKind = Enums['location_kind']
export type LocationFilter = 'kinds' | 'statuses'

export async function listLocations(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['location_sort'], LocationFilter>,
) {
  const { data, error } = await client.rpc('list_locations', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_kinds: chosen.kinds as LocationKind[],
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function listSizes(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['size_sort'], 'statuses'>,
) {
  const { data, error } = await client.rpc('list_sizes', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getLocation(client: AppClient, locationId: string) {
  const { data, error } = await client
    .from('locations')
    .select('id, name, kind, address, archived_at')
    .eq('id', locationId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getSize(client: AppClient, sizeId: string) {
  const { data, error } = await client
    .from('sizes')
    .select('id, name, archived_at')
    .eq('id', sizeId)
    .maybeSingle()
  if (error) throw error
  return data
}

type LocationValues = { name: string; kind: LocationKind; address: string }

export async function saveLocation(
  client: AppClient,
  ids: { brand_id: string; location_id: string },
  values: LocationValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_location', { ...ids, ...values, ...draft })
  if (error) throw error
}

export async function saveSize(
  client: AppClient,
  ids: { brand_id: string; size_id: string },
  values: { name: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_size', { ...ids, ...values, ...draft })
  if (error) throw error
}

export async function archiveLocation(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_location_archived', {
    location_id: id,
    archived,
  })
  if (error) throw error
}

export async function archiveSize(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_size_archived', { size_id: id, archived })
  if (error) throw error
}

export async function orderSizes(client: AppClient, brandId: string, sizeIds: string[]) {
  const { error } = await client.rpc('order_sizes', {
    brand_id: brandId,
    size_ids: sizeIds,
  })
  if (error) throw error
}

export async function listBankAccounts(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('cash_accounts')
    .select('id, name')
    .eq('brand_id', brandId)
    .eq('kind', 'bank_account')
    .is('archived_at', null)
    .order('name')
  if (error) throw error
  return data
}

export async function getStoreAccounts(client: AppClient, locationId: string) {
  const { data, error } = await client
    .from('store_accounts')
    .select('transfer_account_id, qris_account_id')
    .eq('location_id', locationId)
    .maybeSingle()
  if (error) throw error
  return data
}

type StoreAccounts = { transfer_account_id: string; qris_account_id: string }

export async function saveStoreAccounts(
  client: AppClient,
  locationId: string,
  chosen: StoreAccounts,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_store_accounts', {
    location_id: locationId,
    ...(chosen.transfer_account_id
      ? { transfer_account_id: chosen.transfer_account_id }
      : {}),
    ...(chosen.qris_account_id ? { qris_account_id: chosen.qris_account_id } : {}),
    ...draft,
  })
  if (error) throw error
}
