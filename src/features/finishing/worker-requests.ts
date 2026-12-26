import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']

export type FinishingWorker = Omit<
  Functions['list_finishing_workers']['Returns'][number],
  'last_worked_on'
> & { last_worked_on: string | null }

export async function listFinishingWorkers(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['amount_sort'], 'unpaid'>,
): Promise<FinishingWorker[]> {
  const [only, another] = chosen.unpaid
  const { data, error } = await client.rpc('list_finishing_workers', {
    ...page,
    brand_id: brandId,
    ...(only && !another ? { only_unpaid: only === 'yes' } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function listWorkerChoices(client: AppClient, brandId: string) {
  const workers = await listFinishingWorkers(client, brandId, {
    search: '',
    sort: 'name',
    chosen: { unpaid: [] },
    after_id: undefined,
    page_size: 100,
  })
  return workers.map(({ id, code, name, can_work }) => ({
    value: id,
    label: `${code} · ${name}`,
    can_work,
  }))
}
