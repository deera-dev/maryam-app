import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { ReportRow } from './report-requests'
import type { AmountKind, ReportColumn, ReportView } from './report-types'

const texts = messages.report
const monthFormat = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatAmount(kind: AmountKind, amount: number) {
  if (kind === 'money') return formatRupiah(amount)
  if (kind === 'pieces') return formatPieces(amount)
  if (kind === 'number') return formatNumber(amount)
  if (kind === 'percent') return `${formatNumber(amount)}%`
  return texts[kind].replace('{amount}', formatNumber(amount))
}

export function labelInTable({ label, kind }: ReportColumn) {
  if (kind === 'money') return texts.rupiah.replace('{name}', label)
  return kind === 'percent' ? texts.percent.replace('{name}', label) : label
}

export function nameOfRow(
  { by, rowNames, unnamed = texts.unnamed }: ReportView,
  { id, name, day }: ReportRow,
) {
  if (rowNames) return rowNames[id] ?? unnamed
  if (by === 'month' && day) return monthFormat.format(new Date(day))
  if (by === 'document') return name ?? unnamed
  return name ?? (day ? formatDay(day) : unnamed)
}

export function factsOfRow({ detail }: ReportView, row: ReportRow) {
  return detail ? detail(row) : row.detail
}

export function detailOfRow(view: ReportView, row: ReportRow) {
  const day = view.by === 'document' && row.day ? formatDay(row.day) : null
  return joinFacts([day, factsOfRow(view, row)])
}
