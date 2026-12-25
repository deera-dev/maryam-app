import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/list-screen'

type Enums = Database['public']['Enums']
export type FabricUnit = Enums['fabric_unit']
type FabricFilter = 'types' | 'suppliers' | 'colors' | 'units' | 'stock' | 'statuses'

export async function listFabrics(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['fabric_sort'], FabricFilter>,
) {
  const { data, error } = await client.rpc('list_fabrics', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_type_ids: chosen.types,
    only_supplier_ids: chosen.suppliers,
    only_color_ids: chosen.colors,
    only_units: chosen.units as FabricUnit[],
    only_stock: chosen.stock as Enums['stock_level'][],
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getFabric(client: AppClient, fabricId: string) {
  const { data, error } = await client
    .from('fabrics')
    .select(
      'id, name, vendor_code, short_code, unit, supplier_id, fabric_type_id, archived_at, fabric_colorways(id, code, color_id, archived_at)',
    )
    .eq('id', fabricId)
    .order('code', { referencedTable: 'fabric_colorways' })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getFabricStock(client: AppClient, fabricId: string) {
  const { data, error } = await client.rpc('get_fabric_stock', { fabric_id: fabricId })
  if (error) throw error
  return data
}
