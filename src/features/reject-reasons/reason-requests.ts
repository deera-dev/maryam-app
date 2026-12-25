import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']

export async function listRejectReasons(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['name_sort'], 'statuses'>,
) {
  const { data, error } = await client.rpc('list_reject_reasons', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getRejectReason(client: AppClient, reasonId: string) {
  const { data, error } = await client
    .from('reject_reasons')
    .select('id, name, is_sewing_fault, archived_at')
    .eq('id', reasonId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveRejectReason(
  client: AppClient,
  ids: { brand_id: string; reject_reason_id: string },
  values: { name: string; cause: 'sewing' | 'other' },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_reject_reason', {
    ...ids,
    ...draft,
    name: values.name,
    is_sewing_fault: values.cause === 'sewing',
  })
  if (error) throw error
}

export async function archiveRejectReason(
  client: AppClient,
  id: string,
  archived: boolean,
) {
  const { error } = await client.rpc('set_reject_reason_archived', {
    reject_reason_id: id,
    archived,
  })
  if (error) throw error
}
