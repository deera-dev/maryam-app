import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
type Row = Database['public']['Functions']['get_report']['Returns'][number]

export type ReportKind = Enums['report_kind']
export type ReportGrouping = Enums['report_grouping']

const amounts = z.record(z.string(), z.number().nullable())
export type Amounts = z.infer<typeof amounts>

export type ReportRow = { [Key in Exclude<keyof Row, 'id'>]: Row[Key] | null } & {
  id: string
  amounts: Amounts
  totals: Amounts
}

export type ReportFilter = 'dates' | 'places'
export type ReportPage = ListPage<string, ReportFilter>

export type ReportScope = {
  brandId: string
  report: ReportKind
  by: ReportGrouping
  of?: string | undefined
}

export async function getReport(
  client: AppClient,
  { brandId, report, by, of }: ReportScope,
  { chosen, after_id, ...page }: ReportPage,
): Promise<ReportRow[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('get_report', {
    ...page,
    brand_id: brandId,
    report,
    counted_by: by,
    only_place_ids: chosen.places,
    ...(from ? { from_day: from } : {}),
    ...(until ? { until_day: until } : {}),
    ...(of ? { of_id: of } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data.map((row) => ({
    ...row,
    amounts: amounts.parse(row.amounts),
    totals: amounts.parse(row.totals),
  }))
}
