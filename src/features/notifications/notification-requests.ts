import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { matchingKinds } from './notification-text'

type Schema = Database['public']
export type NotificationKind = Schema['Enums']['notification_kind']
type NotificationSort = Schema['Enums']['notification_sort']
type NotificationStatus = Schema['Enums']['notification_status']

type Row = Schema['Functions']['list_notifications']['Returns'][number]
type MissingKeys =
  | 'source_id'
  | 'person_name'
  | 'recorded_by_name'
  | 'direction'
  | 'amount'
  | 'document_number'
  | 'note'
  | 'summary_day'
export type AppNotification = Omit<Row, MissingKeys | 'summary_counts'> & {
  [Key in MissingKeys]: Row[Key] | null
} & { summary_counts: Record<string, number> | null }
export type NotificationTarget = Pick<
  AppNotification,
  'kind' | 'source_id' | 'person_name' | 'summary_day'
>

export async function listNotifications(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<NotificationSort, 'statuses' | 'kinds'>,
): Promise<AppNotification[]> {
  const { data, error } = await client.rpc('list_notifications', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    matching_kinds: matchingKinds(page.search),
    only_kinds: chosen.kinds as NotificationKind[],
    only_statuses: chosen.statuses as NotificationStatus[],
  })
  if (error) throw error
  return data as AppNotification[]
}

export async function countUnread(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('count_unread_notifications', {
    brand_id: brandId,
  })
  if (error) throw error
  return data
}

export async function readNotifications(client: AppClient, brandId: string, id?: string) {
  const { error } = await client.rpc('read_notifications', {
    brand_id: brandId,
    ...(id ? { notification_id: id } : {}),
  })
  if (error) throw error
}

export async function getNotification(
  client: AppClient,
  brandId: string,
  id: string,
): Promise<NotificationTarget | null> {
  const { data, error } = await client
    .rpc('get_notification', { brand_id: brandId, notification_id: id })
    .maybeSingle()
  if (error) throw error
  return data
}
