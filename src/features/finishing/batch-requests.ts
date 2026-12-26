import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { StampedRecord } from '@/shared/records/record-stamps'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Opened = Functions['get_finishing_batch']['Returns'][number]
type EmptyColumn =
  keyof StampedRecord | 'note' | 'received_at' | 'received_by_name' | 'own_void_until'

const itemRules = z.array(
  z.object({
    id: z.string(),
    model_id: z.string(),
    model_code: z.string(),
    color_name: z.string(),
    size_name: z.string(),
    quantity: z.number(),
    received: z.number().nullable(),
  }),
)

export type BatchItem = z.infer<typeof itemRules>[number]
export type Batch = Omit<Opened, EmptyColumn | 'items'> &
  StampedRecord & {
    note: string | null
    received_at: string | null
    received_by_name: string | null
    own_void_until: string | null
    items: BatchItem[]
  }
export type BatchRow = Omit<
  Functions['list_finishing_batches']['Returns'][number],
  'created_by_name' | 'received_quantity'
> & { created_by_name: string | null; received_quantity: number | null }

export async function listBatches(
  client: AppClient,
  brandId: string,
  page: ListPage<Enums['quantity_sort'], 'dates' | 'locations' | 'statuses'>,
): Promise<BatchRow[]> {
  const { chosen, after_id, ...rest } = page
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_finishing_batches', {
    ...rest,
    brand_id: brandId,
    only_location_ids: chosen.locations,
    only_statuses: chosen.statuses as Enums['finishing_batch_status'][],
    ...(from ? { sent_from: from } : {}),
    ...(until ? { sent_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function getBatch(
  client: AppClient,
  batchId: string,
): Promise<Batch | null> {
  const { data, error } = await client
    .rpc('get_finishing_batch', { finishing_batch_id: batchId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, items: itemRules.parse(data.items) }
}

export async function handOverGoods(
  client: AppClient,
  goods: Omit<Functions['hand_over_finished_goods']['Args'], keyof DraftKey>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('hand_over_finished_goods', { ...goods, ...draft })
  if (error) throw error
}

export async function receiveBatch(
  client: AppClient,
  batchId: string,
  received: Functions['receive_finishing_batch']['Args']['received'],
  draft: DraftKey,
) {
  const { error } = await client.rpc('receive_finishing_batch', {
    finishing_batch_id: batchId,
    received,
    ...draft,
  })
  if (error) throw error
}

export async function voidBatch(client: AppClient, batchId: string, reason: string) {
  const { error } = await client.rpc('void_finishing_batch', {
    finishing_batch_id: batchId,
    reason,
  })
  if (error) throw error
}
