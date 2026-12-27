import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import {
  type AdjustmentFilter,
  readAdjustmentPage,
} from '@/shared/adjustments/adjustment-filters'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
export type Direction = Enums['pay_direction']
export type AdjustmentSort = Enums['amount_sort']
export type AdjustmentStatus = Enums['pay_adjustment_status']

type Row = Database['public']['Functions']['list_salary_adjustments']['Returns'][number]
type MissingKeys =
  'salary_payment_id' | 'slip_number' | 'recorded_by_name' | 'void_reason' | 'kind_name'
export type Adjustment = Omit<Row, MissingKeys> & {
  [Key in MissingKeys]: Row[Key] | null
}

export async function listAdjustments(
  client: AppClient,
  brandId: string,
  page: ListPage<AdjustmentSort, AdjustmentFilter>,
): Promise<Adjustment[]> {
  const { data, error } = await client.rpc('list_salary_adjustments', {
    ...readAdjustmentPage(page),
    brand_id: brandId,
  })
  if (error) throw error
  return data
}

export type AdjustmentValues = {
  staff_id: string
  direction: Direction
  kind_id: string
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
  const { error } = await client.rpc('record_salary_adjustment', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function voidAdjustment(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('void_salary_adjustment', {
    salary_adjustment_id: id,
    reason,
  })
  if (error) throw error
}
