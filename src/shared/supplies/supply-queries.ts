import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/list-screen'

type Enums = Database['public']['Enums']

export async function listSupplies(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Enums['supply_sort'], 'levels' | 'types' | 'statuses'>,
) {
  const { data, error } = await client.rpc('list_supplies', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_type_ids: chosen.types,
    only_levels: chosen.levels as Enums['supply_level'][],
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getSupply(client: AppClient, supplyId: string) {
  const { data, error } = await client
    .from('supplies')
    .select('id, name, code, unit, minimum_quantity, supply_type_id, archived_at')
    .eq('id', supplyId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getSupplyStock(client: AppClient, supplyId: string) {
  const { data, error } = await client
    .rpc('get_supply_stock', { supply_id: supplyId })
    .maybeSingle()
  if (error) throw error
  return data
}
