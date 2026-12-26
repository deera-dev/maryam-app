import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']

export type ResellerRow = Omit<
  Functions['list_resellers']['Returns'][number],
  'phone' | 'archived_at'
> & { phone: string | null; archived_at: string | null }
export type ResellerFilter = 'regions' | 'unpaid' | 'statuses'

export async function listResellers(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['reseller_sort'], ResellerFilter>,
): Promise<ResellerRow[]> {
  const { data, error } = await client.rpc('list_resellers', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_regions: chosen.regions,
    only_statuses: chosen.statuses as Enums['master_status'][],
    only_unpaid: chosen.unpaid.length > 0,
  })
  if (error) throw error
  return data
}

export async function listRegions(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('list_reseller_regions', { brand_id: brandId })
  if (error) throw error
  return data
}

export async function getReseller(client: AppClient, resellerId: string) {
  const { data, error } = await client
    .from('resellers')
    .select('id, name, region, phone, address, archived_at')
    .eq('id', resellerId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveReseller(
  client: AppClient,
  reseller: Omit<Functions['save_reseller']['Args'], 'draft_id' | 'editing_key'>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_reseller', { ...reseller, ...draft })
  if (error) throw error
}

export async function archiveReseller(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_reseller_archived', {
    reseller_id: id,
    archived,
  })
  if (error) throw error
}

export async function getResellerDebt(client: AppClient, resellerId: string) {
  const { data, error } = await client
    .rpc('get_reseller_debt', { reseller_id: resellerId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, debt_limit: data.debt_limit as number | null }
}

export async function setDebtLimit(
  client: AppClient,
  resellerId: string,
  limit: number | null,
) {
  const { error } = await client.rpc('set_reseller_debt_limit', {
    reseller_id: resellerId,
    ...(limit === null ? {} : { debt_limit: limit }),
  })
  if (error) throw error
}
