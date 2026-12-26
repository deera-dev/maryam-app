import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']

export type TaskRow = Omit<
  Functions['list_finishing_tasks']['Returns'][number],
  'amount' | 'archived_at'
> & { amount: number | null; archived_at: string | null }

export async function listTasks(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['size_sort'], 'statuses'>,
): Promise<TaskRow[]> {
  const { data, error } = await client.rpc('list_finishing_tasks', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export function listTasksInOrder(client: AppClient, brandId: string) {
  return listTasks(client, brandId, {
    search: '',
    sort: 'place',
    chosen: { statuses: [] },
    after_id: undefined,
    page_size: 100,
  })
}

export async function getTask(client: AppClient, taskId: string) {
  const { data, error } = await client
    .from('finishing_tasks')
    .select('id, name, archived_at')
    .eq('id', taskId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveTask(
  client: AppClient,
  ids: { brand_id: string; finishing_task_id: string },
  values: { name: string },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_finishing_task', {
    ...ids,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function archiveTask(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_finishing_task_archived', {
    finishing_task_id: id,
    archived,
  })
  if (error) throw error
}

export async function orderTasks(client: AppClient, brandId: string, taskIds: string[]) {
  const { error } = await client.rpc('order_finishing_tasks', {
    brand_id: brandId,
    finishing_task_ids: taskIds,
  })
  if (error) throw error
}
