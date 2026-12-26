import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']

export type WorkStatus = Enums['finishing_work_status']
export type WorkSort = Enums['quantity_sort']
export type FinishingWork = Omit<
  Functions['list_finishing_work']['Returns'][number],
  'slip_number' | 'note' | 'recorded_by_name' | 'void_reason'
> & {
  slip_number: string | null
  note: string | null
  recorded_by_name: string | null
  void_reason: string | null
}
export type WorkPage = ListPage<WorkSort, 'tasks' | 'workers' | 'statuses' | 'dates'>

export async function listWork(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: WorkPage,
  modelId?: string,
): Promise<FinishingWork[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_finishing_work', {
    ...page,
    brand_id: brandId,
    only_task_ids: chosen.tasks,
    only_worker_ids: chosen.workers,
    only_statuses: chosen.statuses as WorkStatus[],
    ...(modelId ? { only_model_id: modelId } : {}),
    ...(from ? { worked_from: from } : {}),
    ...(until ? { worked_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

type RecordedWork = {
  product_model_id: string
  worked_on: string
  lines: { finishing_task_id: string; worker_id: string; quantity: number }[]
  note: string
}

export async function recordWork(client: AppClient, work: RecordedWork, draft: DraftKey) {
  const { error } = await client.rpc('record_finishing_work', { ...work, ...draft })
  if (error) throw error
}

export async function voidWork(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('void_finishing_work', {
    finishing_work_log_id: id,
    reason,
  })
  if (error) throw error
}
