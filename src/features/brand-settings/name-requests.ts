import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { NameList } from '@/shared/records/name-lists'

type Enums = Database['public']['Enums']

export async function listNames(
  client: AppClient,
  list: NameList,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['name_sort'], 'statuses'>,
) {
  const { data, error } = await client.rpc('list_names', {
    ...page,
    ...(after_id ? { after_id } : {}),
    list,
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getName(client: AppClient, list: NameList, nameId: string) {
  const { data, error } = await client
    .from(list)
    .select('id, name, archived_at')
    .eq('id', nameId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveName(
  client: AppClient,
  ids: { list: NameList; brand_id: string; name_id: string },
  values: { name: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_name', { ...ids, ...values, ...draft })
  if (error) throw error
}

export async function archiveName(
  client: AppClient,
  list: NameList,
  nameId: string,
  archived: boolean,
) {
  const { error } = await client.rpc('set_name_archived', {
    list,
    name_id: nameId,
    archived,
  })
  if (error) throw error
}
