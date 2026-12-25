import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']

export async function listWorkshops(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['name_sort'], 'statuses'>,
) {
  const { data, error } = await client.rpc('list_sewing_workshops', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getWorkshop(client: AppClient, workshopId: string) {
  const { data, error } = await client
    .from('sewing_workshops')
    .select('id, code, name, phone, note, archived_at')
    .eq('id', workshopId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveWorkshop(
  client: AppClient,
  ids: { brand_id: string; sewing_workshop_id: string },
  values: { code: string; name: string; phone: string; note: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_sewing_workshop', {
    ...ids,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function archiveWorkshop(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_sewing_workshop_archived', {
    sewing_workshop_id: id,
    archived,
  })
  if (error) throw error
}
