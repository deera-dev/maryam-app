import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { accountOf, type WorkerOutput } from './worker-rules'

type Enums = Database['public']['Enums']

export type WorkerRow = Awaited<ReturnType<typeof listWorkers>>[number]

export async function listWorkers(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Enums['worker_sort'], 'statuses' | 'kinds' | 'advances'>,
) {
  const { data, error } = await client.rpc('list_workers', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['master_status'][],
    only_kinds: chosen.kinds as Enums['work_kind'][],
    only_with_advance: chosen.advances?.includes('yes') ?? false,
  })
  if (error) throw error
  return data
}

export async function getWorker(client: AppClient, workerId: string) {
  const { data, error } = await client
    .from('workers')
    .select(
      `id, code, name, phone, note, does_sewing, does_finishing, makes_samples, does_cutting, archived_at,
      worker_payment_accounts (kind, provider, account_number, account_holder)`,
    )
    .eq('id', workerId)
    .is('worker_payment_accounts.replaced_at', null)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function findSimilarWorkers(
  client: AppClient,
  worker: {
    brand_id: string
    worker_id?: string
    name: string
    account_number: string
  },
) {
  const { data, error } = await client.rpc('find_similar_workers', worker)
  if (error) throw error
  return data
}

export async function saveWorker(
  client: AppClient,
  ids: { brand_id: string; worker_id: string },
  values: WorkerOutput,
  draft: DraftKey,
) {
  const { code, name, phone, note, kinds } = values
  const { error } = await client.rpc('save_worker', {
    ...ids,
    ...draft,
    code,
    name,
    phone,
    note,
    does_sewing: kinds.includes('sewing'),
    does_finishing: kinds.includes('finishing'),
    makes_samples: kinds.includes('samples'),
    does_cutting: kinds.includes('cutting'),
    ...accountOf(values),
  })
  if (error) throw error
}

export async function archiveWorker(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_worker_archived', { worker_id: id, archived })
  if (error) throw error
}
