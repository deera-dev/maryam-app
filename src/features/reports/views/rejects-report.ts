import { messages } from '@/shared/messages'
import type { ReportRow } from '../report-requests'
import { drillSearch, type ReportSearch } from '../report-search'
import type { Report, ReportColumn, ReportLink } from '../report-types'
import { monthView } from './period-views'

const texts = messages.report
const { amounts } = texts

const quantity: ReportColumn = {
  key: 'quantity',
  label: amounts.rejected,
  kind: 'pieces',
  isSummed: true,
}
const loss: ReportColumn = {
  key: 'loss',
  label: amounts.loss,
  kind: 'money',
  isSummed: true,
}
const columns: ReportColumn[] = [
  { key: 'sewing_faults', label: amounts.sewingFaults, kind: 'pieces', isSummed: true },
  loss,
  quantity,
]

const toReport = (search: ReportSearch): ReportLink => ({
  to: '/reports/rejects',
  search,
})
const toFindings = ({ record_id, name }: ReportRow, search: ReportSearch) =>
  record_id
    ? toReport({ ...drillSearch(search, 'document'), of: record_id, about: name ?? '' })
    : null

function openFinding({ record_kind, record_id }: ReportRow): ReportLink | null {
  if (!record_id) return null
  return record_kind === 'sewing_card'
    ? { to: '/sewing-cards/$cardId', params: { cardId: record_id } }
    : { to: '/finishing/$modelId', params: { modelId: record_id } }
}

export const rejectsReport: Report = {
  kind: 'rejects',
  title: texts.titles.rejects,
  icon: 'clipboard',
  roles: ['finance'],
  searchLabel: texts.searches.rejects,
  empty: texts.empties.rejects,
  views: [
    {
      by: 'worker',
      label: texts.countings.sewer,
      nameLabel: texts.names.sewer,
      unnamed: texts.unknownSewer,
      main: 'quantity',
      columns,
      open: toFindings,
    },
    {
      by: 'reason',
      label: texts.countings.reason,
      nameLabel: texts.names.reason,
      main: 'quantity',
      columns: [loss, quantity],
      open: toFindings,
    },
    {
      by: 'supplier',
      label: texts.countings.supplier,
      nameLabel: texts.names.supplier,
      main: 'quantity',
      columns,
      open: toFindings,
    },
    {
      by: 'model',
      label: texts.countings.model,
      nameLabel: texts.names.model,
      main: 'quantity',
      columns,
      open: toFindings,
    },
    monthView({ main: 'quantity', columns, toReport, next: 'reason' }),
    {
      by: 'document',
      label: texts.countings.reject,
      nameLabel: texts.names.document,
      main: 'quantity',
      isDated: true,
      columns: [loss, quantity],
      open: openFinding,
    },
  ],
  totals: [
    { key: 'quantity', label: amounts.rejected, kind: 'pieces' },
    { key: 'loss', label: amounts.loss, kind: 'money' },
    { key: 'sewing_faults', label: amounts.sewingFaults, kind: 'pieces' },
  ],
  note: ({ loss }) => (loss ? texts.lossHint : null),
}
