import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'

type Enums = Database['public']['Enums']
export type Direction = Enums['pay_direction']
export type AdjustmentStatus = Enums['pay_adjustment_status']

type Row = Database['public']['Functions']['list_pay_adjustments']['Returns'][number]
type MissingKeys = 'wage_payment_id' | 'slip_number' | 'recorded_by_name' | 'void_reason'
export type Adjustment = Omit<Row, MissingKeys> & {
  [Key in MissingKeys]: Row[Key] | null
}

type AdjustmentPage = {
  search: string
  directions: Direction[]
  statuses: AdjustmentStatus[]
  after_id: string | undefined
  page_size: number
}

export async function listAdjustments(
  client: AppClient,
  brandId: string,
  { after_id, directions, statuses, ...page }: AdjustmentPage,
): Promise<Adjustment[]> {
  const { data, error } = await client.rpc('list_pay_adjustments', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_directions: directions,
    only_statuses: statuses,
  })
  if (error) throw error
  return data
}

export type AdjustmentValues = {
  worker_id: string
  direction: Direction
  amount: number
  reason: string
  occurred_on: string
}

export async function recordAdjustment(
  client: AppClient,
  brandId: string,
  values: AdjustmentValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_pay_adjustment', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function voidAdjustment(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('void_pay_adjustment', {
    pay_adjustment_id: id,
    reason,
  })
  if (error) throw error
}
