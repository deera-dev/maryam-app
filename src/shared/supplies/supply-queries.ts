import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
type ListedSupply = Database['public']['Functions']['list_supplies']['Returns'][number]
type EmptyColumn =
  'code' | 'minimum_quantity' | 'last_price' | 'last_purchased_on' | 'archived_at'

export type SupplyRow = Omit<ListedSupply, EmptyColumn> & {
  [Column in EmptyColumn]: ListedSupply[Column] | null
}

export async function listSupplies(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Enums['supply_sort'], 'levels' | 'types' | 'statuses'>,
): Promise<SupplyRow[]> {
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
