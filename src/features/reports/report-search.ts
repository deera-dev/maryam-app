import { isPeriod } from './report-period'

export type ReportSearch = {
  by?: string
  period?: string
  place?: string
  of?: string
  about?: string
  sort?: string
  q?: string
}

export type ReportChange = { [Key in keyof ReportSearch]?: string | undefined }

const idPattern = /^[0-9a-f-]{36}$/

export function readReportSearch(search: Record<string, unknown>): ReportSearch {
  const { by, period, place, of, about, sort, q } = search
  const isId = typeof of === 'string' && idPattern.test(of)
  return {
    ...(typeof by === 'string' ? { by } : {}),
    ...(isPeriod(period) ? { period } : {}),
    ...(typeof place === 'string' && place ? { place } : {}),
    ...(isId ? { of } : {}),
    ...(isId && typeof about === 'string' ? { about: about.slice(0, 80) } : {}),
    ...(typeof sort === 'string' ? { sort } : {}),
    ...(q ? { q: String(q) } : {}),
  }
}

export function drillSearch({ period, place, of, about, q }: ReportSearch, by: string) {
  return {
    by,
    ...(period ? { period } : {}),
    ...(place ? { place } : {}),
    ...(of ? { of } : {}),
    ...(about ? { about } : {}),
    ...(q ? { q } : {}),
  }
}
