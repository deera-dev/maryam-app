import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Schema = Database['public']
type Row = Schema['Functions']['list_problem_reports']['Returns'][number]
type MissingKeys =
  'reporter_name' | 'recorded_by_name' | 'screen' | 'app_version' | 'device'
export type ReportSort = Schema['Enums']['problem_report_sort']
export type ReportSource = Schema['Enums']['problem_report_source']
export type ReportStatus = Schema['Enums']['problem_report_status']
export type ReportFilter = 'dates' | 'sources' | 'statuses'
export type ProblemReport = Omit<Row, MissingKeys> & {
  [Key in MissingKeys]: Row[Key] | null
}

export async function listReports(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<ReportSort, ReportFilter>,
): Promise<ProblemReport[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_problem_reports', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(from ? { reported_from: from } : {}),
    ...(until ? { reported_until: until } : {}),
    brand_id: brandId,
    only_sources: chosen.sources as ReportSource[],
    only_statuses: chosen.statuses as ReportStatus[],
  })
  if (error) throw error
  return data
}

export async function getReport(
  client: AppClient,
  reportId: string,
): Promise<ProblemReport | null> {
  const { data, error } = await client
    .rpc('get_problem_report', { report_id: reportId })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function setReportStatus(
  client: AppClient,
  reportId: string,
  status: ReportStatus,
) {
  const { error } = await client.rpc('set_problem_report_status', {
    report_id: reportId,
    status,
  })
  if (error) throw error
}

type WrittenReport = {
  source: Exclude<ReportSource, 'app'>
  description: string
  reporter_id: string
}

export async function recordReport(
  client: AppClient,
  brandId: string,
  { reporter_id, ...report }: WrittenReport,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_problem_report', {
    ...report,
    brand_id: brandId,
    ...(reporter_id ? { reporter_id } : {}),
    ...draft,
  })
  if (error) throw error
}

export async function listReporters(
  client: AppClient,
  brandId: string,
  { search, after_id }: { search: string; after_id: string | undefined },
) {
  const { data, error } = await client.rpc('list_staff', {
    brand_id: brandId,
    search,
    only_statuses: ['active'],
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data.map(({ id, full_name, username }) => ({
    id,
    name: (full_name as string | null) ?? username,
  }))
}

export async function getReporterName(
  client: AppClient,
  brandId: string,
  staffId: string,
) {
  const { data, error } = await client
    .rpc('get_staff', { brand_id: brandId, staff_id: staffId })
    .maybeSingle()
  if (error) throw error
  return data ? ((data.full_name as string | null) ?? data.username) : ''
}
