import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']

export type SupplierRow = Awaited<ReturnType<typeof listSuppliers>>[number]

export async function listSuppliers(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['supplier_sort'], 'statuses' | 'debt'>,
) {
  const { data, error } = await client.rpc('list_suppliers', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
    only_with_debt: (chosen.debt ?? []).length > 0,
  })
  if (error) throw error
  return data
}

export async function getSupplier(client: AppClient, supplierId: string) {
  const { data, error } = await client
    .from('suppliers')
    .select('id, name, phone, address, archived_at')
    .eq('id', supplierId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function listDebts(client: AppClient, supplierId: string) {
  const { data, error } = await client
    .from('payables')
    .select('id, document_number, amount, due_date')
    .eq('supplier_id', supplierId)
    .is('voided_at', null)
    .order('due_date')
    .order('id')
  if (error) throw error
  return data
}

export async function saveSupplier(
  client: AppClient,
  ids: { brand_id: string; supplier_id: string },
  values: { name: string; phone: string; address: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_supplier', { ...ids, ...values, ...draft })
  if (error) throw error
}

export async function archiveSupplier(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_supplier_archived', {
    supplier_id: id,
    archived,
  })
  if (error) throw error
}
