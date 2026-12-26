import { today } from '@/shared/format'
import { describeDates } from '@/shared/list/date-range'
import { messages } from '@/shared/messages'
import { factsOfRow, labelInTable, nameOfRow } from './format-amount'
import type { ReportRow } from './report-requests'
import type { AmountKind, Report, ReportView } from './report-types'

const texts = messages.report

export const dayPattern = /^\d{4}-\d{2}-\d{2}$/

export type FileColumn = { label: string; kind: AmountKind | 'text' | 'date' }
export type FileCell = string | number | null
export type ReportFile = {
  fileName: string
  title: string
  about: string[]
  columns: FileColumn[]
  rows: FileCell[][]
  totals: FileCell[]
}

type ReportFileOptions = {
  report: Report
  view: ReportView
  brandName: string
  rows: ReportRow[]
  about: (string | undefined)[]
  note?: string | null | undefined
  days: string[]
}

export function makeReportFile(options: ReportFileOptions): ReportFile {
  const { report, view, brandName, rows, about, note, days } = options
  const columns = view.columns.filter(({ key }) =>
    rows.some(({ amounts }) => typeof amounts[key] === 'number'),
  )
  const details = rows.map((row) => factsOfRow(view, row))
  const isDay = view.by === 'day'
  const hasDays = view.by === 'document'
  const hasDetails = details.some(Boolean)
  const totals = rows[0]?.totals ?? {}

  return {
    fileName: [report.title, view.label, today()]
      .join(' ')
      .replaceAll(' ', '-')
      .toLowerCase(),
    title: report.title,
    about: [
      brandName,
      view.isNow ? texts.now : (describeDates(days) ?? texts.periods.all),
      [`${texts.countedBy} ${view.label.toLowerCase()}`, ...about]
        .filter(Boolean)
        .join(', '),
      ...(note ? [note] : []),
    ],
    columns: [
      { label: view.nameLabel, kind: isDay ? 'date' : 'text' },
      ...(hasDays ? [{ label: texts.names.day, kind: 'date' as const }] : []),
      ...(hasDetails ? [{ label: texts.detail, kind: 'text' as const }] : []),
      ...columns.map((column) => ({ label: labelInTable(column), kind: column.kind })),
    ],
    rows: rows.map((row, index) => [
      isDay ? row.day : nameOfRow(view, row),
      ...(hasDays ? [row.day] : []),
      ...(hasDetails ? [details[index] ?? null] : []),
      ...columns.map(({ key }) => row.amounts[key] ?? null),
    ]),
    totals: [
      texts.total,
      ...(hasDays ? [null] : []),
      ...(hasDetails ? [null] : []),
      ...columns.map(({ key, isSummed }) => (isSummed ? (totals[key] ?? null) : null)),
    ],
  }
}
