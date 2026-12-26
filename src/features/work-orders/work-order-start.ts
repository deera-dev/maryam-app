import type { AppClient } from '@/lib/supabase'
import { today } from '@/shared/format'
import { getWorkOrder, type WorkOrder } from '@/shared/work-orders/work-order-queries'
import { getNewestOrder } from './work-order-requests'
import type { WorkOrderInput } from './work-order-rules'

const idsOf = (named: { id: string }[]) => JSON.stringify(named.map(({ id }) => id))

export function toInput(order: WorkOrder): WorkOrderInput {
  return {
    cutter_id: order.cutter_id,
    ordered_on: order.ordered_on,
    main_fabric_id: order.main_fabric_id,
    combination_fabric_ids: idsOf(order.combinations),
    size_ids: idsOf(order.sizes),
    pattern_code: order.pattern_code ?? '',
    sample: order.change_note ? 'changed' : 'same',
    change_note: order.change_note ?? '',
    note: order.note ?? '',
    photo_path: order.photo_path ?? '',
    short_code: order.own_short_code ?? '',
  }
}

export async function startOrder(
  client: AppClient,
  brandId: string,
  { likeId, cutterId }: { likeId: string | undefined; cutterId: string },
): Promise<WorkOrderInput> {
  const like = likeId ? await getWorkOrder(client, likeId) : null
  if (like) return { ...toInput(like), ordered_on: today(), short_code: '' }
  const newest = await getNewestOrder(client, brandId)
  return {
    cutter_id: cutterId,
    ordered_on: today(),
    main_fabric_id: '',
    combination_fabric_ids: '[]',
    size_ids: idsOf(newest?.sizes ?? []),
    pattern_code: '',
    sample: 'same',
    change_note: '',
    note: '',
    photo_path: '',
    short_code: '',
  }
}
