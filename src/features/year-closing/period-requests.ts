import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Row = Database['public']['Functions']['list_fiscal_periods']['Returns'][number]

export type FiscalPeriod = Omit<Row, 'ends_on' | 'next_name'> & {
  ends_on: string | null
  next_name: string | null
}

export async function listPeriods(
  client: AppClient,
  brandId: string,
): Promise<FiscalPeriod[]> {
  const { data, error } = await client.rpc('list_fiscal_periods', { brand_id: brandId })
  if (error) throw error
  return data
}

export async function closePeriod(client: AppClient, periodId: string) {
  const { error } = await client.rpc('close_fiscal_period', {
    fiscal_period_id: periodId,
  })
  if (error) throw error
}

export async function reopenPeriod(client: AppClient, periodId: string) {
  const { error } = await client.rpc('reopen_fiscal_period', {
    fiscal_period_id: periodId,
  })
  if (error) throw error
}
