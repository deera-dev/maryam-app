import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { namedRules, type WorkOrder } from '@/shared/work-orders/work-order-queries'
import type { WorkOrderOutput } from './work-order-rules'

type Enums = Database['public']['Enums']
type ListedOrder = Database['public']['Functions']['list_work_orders']['Returns'][number]
export type WorkOrderFilter =
  'statuses' | 'cutters' | 'fabrics' | 'sizes' | 'samples' | 'dates'

export type WorkOrderRow = Omit<ListedOrder, 'pattern_code' | 'photo_path' | 'sizes'> & {
  pattern_code: string | null
  photo_path: string | null
} & Pick<WorkOrder, 'sizes'>

type Page = ListPage<Enums['work_order_sort'], WorkOrderFilter>

export async function listWorkOrders(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: Page,
): Promise<WorkOrderRow[]> {
  const [from, until] = chosen.dates
  const [sample, other] = chosen.samples
  const { data, error } = await client.rpc('list_work_orders', {
    ...page,
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['work_order_status'][],
    only_cutter_ids: chosen.cutters,
    only_fabric_ids: chosen.fabrics,
    only_size_ids: chosen.sizes,
    ...(sample && !other ? { only_changed: sample === 'changed' } : {}),
    ...(from ? { ordered_from: from } : {}),
    ...(until ? { ordered_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data.map((row) => ({ ...row, sizes: namedRules.parse(row.sizes) }))
}

const noFilters: Page['chosen'] = {
  statuses: [],
  cutters: [],
  fabrics: [],
  sizes: [],
  samples: [],
  dates: [],
}

export async function getNewestOrder(client: AppClient, brandId: string) {
  const [newest] = await listWorkOrders(client, brandId, {
    search: '',
    sort: 'newest',
    chosen: noFilters,
    after_id: undefined,
    page_size: 1,
  })
  return newest
}

export async function saveWorkOrder(
  client: AppClient,
  ids: { brand_id: string; work_order_id: string },
  { sample, ...order }: WorkOrderOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_work_order', {
    ...ids,
    ...order,
    change_note: sample === 'changed' ? order.change_note : '',
    ...draft,
  })
  if (error) throw error
}

export async function voidWorkOrder(client: AppClient, orderId: string, reason: string) {
  const { error } = await client.rpc('void_work_order', {
    work_order_id: orderId,
    reason,
  })
  if (error) throw error
}

export async function previewCode(
  client: AppClient,
  order: Database['public']['Functions']['preview_work_order_code']['Args'],
) {
  const { data, error } = await client.rpc('preview_work_order_code', order)
  if (error) throw error
  return data
}

export async function listPatternCodes(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('list_pattern_codes', { brand_id: brandId })
  if (error) throw error
  return data
}
