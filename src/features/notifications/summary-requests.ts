import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'

type Schema = Database['public']
export type SummaryPart = Schema['Enums']['daily_summary_part']
type Row = Schema['Functions']['get_daily_summary']['Returns'][number]
export type SummaryLine = Omit<Row, 'quantity' | 'amount'> & {
  quantity: number | null
  amount: number | null
}

export async function getDailySummary(
  client: AppClient,
  brandId: string,
  day: string,
): Promise<SummaryLine[]> {
  const { data, error } = await client.rpc('get_daily_summary', {
    brand_id: brandId,
    day,
  })
  if (error) throw error
  return data
}

export type SummarySettings = { send_time: string; parts: string }

export async function loadSummarySettings(
  client: AppClient,
  brandId: string,
): Promise<SummarySettings> {
  const { data, error } = await client
    .from('brand_settings')
    .select('daily_notification_time, daily_summary_parts')
    .eq('brand_id', brandId)
    .single()
  if (error) throw error
  return {
    send_time: data.daily_notification_time?.slice(0, 5) ?? '',
    parts: data.daily_summary_parts.join(),
  }
}

export async function saveSummarySettings(
  client: AppClient,
  brandId: string,
  { send_time, parts }: { send_time: string; parts: SummaryPart[] },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_daily_summary', {
    brand_id: brandId,
    parts,
    ...(send_time ? { send_time } : {}),
    ...draft,
  })
  if (error) throw error
}
