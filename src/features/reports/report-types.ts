import type { LinkProps } from '@tanstack/react-router'
import type { PageRoles, StaffBrand } from '@/shared/current-staff'
import type { IconName } from '@/shared/icons/shapes'
import type { Amounts, ReportGrouping, ReportKind, ReportRow } from './report-requests'
import type { ReportSearch } from './report-search'

export type AmountKind =
  'money' | 'pieces' | 'documents' | 'models' | 'number' | 'percent'
export type ReportLink = Pick<LinkProps, 'to' | 'params' | 'search'>

export type ReportColumn = {
  key: string
  label: string
  kind: AmountKind
  isSummed?: boolean
  isPlain?: boolean
}

export type ReportView = {
  by: ReportGrouping
  label: string
  nameLabel: string
  main: string
  columns: ReportColumn[]
  isDated?: boolean
  isNow?: boolean
  rowNames?: Record<string, string>
  unnamed?: string
  usualSort?: string
  moreSorts?: ReportColumn[]
  detail?: (row: ReportRow) => string | null
  open: (row: ReportRow, search: ReportSearch) => ReportLink | null
}

export type ReportTotal = {
  key: string
  label: string
  kind: AmountKind
  open?: (search: ReportSearch, brand: StaffBrand) => ReportLink | null
}

export type Report = {
  kind: ReportKind
  title: string
  icon: IconName
  roles: PageRoles
  searchLabel: string
  empty: string
  hasPlaces?: boolean
  views: [ReportView, ...ReportView[]]
  totals: ReportTotal[]
  note?: (totals: Amounts, brand: StaffBrand) => string | null
}

export function viewOf({ views }: Report, by: string | undefined) {
  return views.find((view) => view.by === by) ?? views[0]
}
