import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']

export async function listCutters(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['name_sort'], 'statuses'>,
) {
  const { data, error } = await client.rpc('list_cutters', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getCutter(client: AppClient, cutterId: string) {
  const { data, error } = await client
    .from('cutters')
    .select('id, name, initials, worker_id, archived_at')
    .eq('id', cutterId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function suggestInitials(client: AppClient, brandId: string, name: string) {
  const { data, error } = await client.rpc('suggest_initials', {
    brand_id: brandId,
    name,
  })
  if (error) throw error
  return data as string | null
}

export async function saveCutter(
  client: AppClient,
  ids: { brand_id: string; cutter_id: string },
  values: { name: string; initials: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_cutter', { ...ids, ...values, ...draft })
  if (error) throw error
}

export async function archiveCutter(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_cutter_archived', { cutter_id: id, archived })
  if (error) throw error
}
