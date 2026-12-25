import type { AppClient } from '@/lib/supabase'

type WorkerPage = { search: string; after_id: string | undefined; page_size: number }

export async function searchWorkers(
  client: AppClient,
  brandId: string,
  { after_id, ...page }: WorkerPage,
) {
  const { data, error } = await client.rpc('list_workers', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_kinds: [],
    only_statuses: [],
    sort: 'code',
  })
  if (error) throw error
  return data.map(({ id, code, name }) => ({ id, code, name }))
}

export async function getWorkerName(client: AppClient, workerId: string) {
  const { data, error } = await client
    .from('workers')
    .select('code, name')
    .eq('id', workerId)
    .maybeSingle()
  if (error) throw error
  return data ? `${data.code} · ${data.name}` : ''
}
