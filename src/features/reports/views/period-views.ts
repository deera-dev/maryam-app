import { messages } from '@/shared/messages'
import { oneDay, oneMonth } from '../report-period'
import { drillSearch, type ReportSearch } from '../report-search'
import type { ReportColumn, ReportLink, ReportView } from '../report-types'

const { countings, names } = messages.report

type PeriodViewOptions = {
  main: string
  columns: ReportColumn[]
  toReport: (search: ReportSearch) => ReportLink
  next: string
}

export function dayView({
  main,
  columns,
  toReport,
  next,
}: PeriodViewOptions): ReportView {
  return {
    by: 'day',
    label: countings.day,
    nameLabel: names.day,
    main,
    isDated: true,
    columns,
    open: ({ day }, search) =>
      day ? toReport({ ...drillSearch(search, next), period: oneDay(day) }) : null,
  }
}

export function monthView(options: PeriodViewOptions): ReportView {
  const { main, columns, toReport, next } = options
  return {
    by: 'month',
    label: countings.month,
    nameLabel: names.month,
    main,
    isDated: true,
    columns,
    open: ({ day }, search) =>
      day ? toReport({ ...drillSearch(search, next), period: oneMonth(day) }) : null,
  }
}
