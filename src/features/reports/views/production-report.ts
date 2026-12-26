import { messages } from '@/shared/messages'
import type { ReportRow } from '../report-requests'
import type { ReportSearch } from '../report-search'
import type { Report, ReportColumn, ReportLink } from '../report-types'
import { dayView, monthView } from './period-views'

const texts = messages.report
const { amounts, stagesInTable } = texts

const steps: ReportColumn[] = [
  { key: 'cut', label: amounts.cut, kind: 'pieces', isSummed: true },
  { key: 'sewn', label: amounts.sewn, kind: 'pieces', isSummed: true },
  { key: 'passed', label: amounts.passed, kind: 'pieces', isSummed: true },
  { key: 'rejected', label: amounts.rejected, kind: 'pieces', isSummed: true },
  { key: 'finished', label: amounts.finished, kind: 'pieces', isSummed: true },
]
const pieces: ReportColumn = {
  key: 'pieces',
  label: amounts.inProgress,
  kind: 'pieces',
  isSummed: true,
}

const toReport = (search: ReportSearch): ReportLink => ({
  to: '/reports/production',
  search,
})
const openModel = ({ record_id }: ReportRow): ReportLink | null =>
  record_id ? { to: '/products/$modelId', params: { modelId: record_id } } : null

export const productionReport: Report = {
  kind: 'production',
  title: texts.titles.production,
  icon: 'needle',
  roles: ['finance'],
  searchLabel: messages.stock.searchCode,
  empty: texts.empties.production,
  views: [
    {
      by: 'stage',
      label: texts.countings.stage,
      nameLabel: texts.names.stage,
      main: 'pieces',
      isNow: true,
      usualSort: 'step',
      rowNames: texts.stages,
      columns: [
        pieces,
        { key: 'models', label: amounts.models, kind: 'models', isPlain: true },
      ],
      open: ({ id }, { q }) =>
        toReport({ by: 'position', sort: id, ...(q ? { q } : {}) }),
    },
    {
      by: 'position',
      label: texts.countings.position,
      nameLabel: texts.names.model,
      main: 'pieces',
      isNow: true,
      columns: [
        pieces,
        ...Object.entries(stagesInTable).map(
          ([key, label]): ReportColumn => ({
            key,
            label,
            kind: 'pieces',
            isSummed: true,
          }),
        ),
      ],
      open: openModel,
    },
    dayView({ main: 'finished', columns: steps, toReport, next: 'model' }),
    monthView({ main: 'finished', columns: steps, toReport, next: 'day' }),
    {
      by: 'model',
      label: texts.countings.model,
      nameLabel: texts.names.model,
      main: 'finished',
      columns: steps,
      open: openModel,
    },
  ],
  totals: [
    { key: 'pieces', label: amounts.inProgress, kind: 'pieces' },
    { key: 'finished', label: amounts.finished, kind: 'pieces' },
    { key: 'cut', label: amounts.cut, kind: 'pieces' },
    { key: 'sewn', label: amounts.sewn, kind: 'pieces' },
    { key: 'passed', label: amounts.passed, kind: 'pieces' },
    { key: 'rejected', label: amounts.rejected, kind: 'pieces' },
  ],
}
