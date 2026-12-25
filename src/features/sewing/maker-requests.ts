import type { AppClient } from '@/lib/supabase'
import type { Maker } from './card-requests'

export type MakerRow = Maker & { id: string; code: string; name: string }
type MakerPage = { search: string; after_id: string | undefined; page_size: number }

const workshopPrefix = 'workshop:'

export async function listMakers(
  client: AppClient,
  brandId: string,
  { after_id, ...page }: MakerPage,
): Promise<MakerRow[]> {
  if (after_id?.startsWith(workshopPrefix)) return []
  const workers = await client.rpc('list_workers', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_kinds: ['sewing'],
    only_statuses: [],
    sort: 'code',
  })
  if (workers.error) throw workers.error
  const rows = workers.data.map(({ id, code, name }) => ({
    id,
    code,
    name,
    worker_id: id,
    sewing_workshop_id: null,
  }))
  if (rows.length === page.page_size) return rows

  const workshops = await client.rpc('list_sewing_workshops', {
    ...page,
    brand_id: brandId,
    only_statuses: [],
  })
  if (workshops.error) throw workshops.error
  return [
    ...rows,
    ...workshops.data.map(({ id, code, name }) => ({
      id: `${workshopPrefix}${id}`,
      code,
      name,
      worker_id: null,
      sewing_workshop_id: id,
    })),
  ]
}
