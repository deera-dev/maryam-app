import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/list-screen'
import type { FabricOutput } from './fabric-rules'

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

export async function getFabricCapital(
  client: AppClient,
  brandId: string,
  fabricId: string,
) {
  const { data, error } = await client
    .rpc('get_fabric_capital', { brand_id: brandId, fabric_id: fabricId })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function suggestShortCode(client: AppClient, brandId: string, name: string) {
  const { data, error } = await client.rpc('suggest_short_code', {
    brand_id: brandId,
    name,
  })
  if (error) throw error
  return data as string | null
}

export async function saveFabric(
  client: AppClient,
  ids: { brand_id: string; fabric_id: string },
  values: FabricOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_fabric', { ...ids, ...values, ...draft })
  if (error) throw error
}

export async function archiveFabric(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_fabric_archived', { fabric_id: id, archived })
  if (error) throw error
}
