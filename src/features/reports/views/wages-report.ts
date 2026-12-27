import { messages } from '@/shared/messages'
import { oneDay } from '../report-period'
import { drillSearch, type ReportSearch } from '../report-search'
import type { Report, ReportColumn, ReportLink } from '../report-types'
import { monthView } from './period-views'

const texts = messages.report
const { amounts } = texts

const wages: ReportColumn[] = [
  { key: 'sewing', label: amounts.sewingWage, kind: 'money', isSummed: true },
  { key: 'finishing', label: amounts.finishingWage, kind: 'money', isSummed: true },
  { key: 'cutting', label: amounts.cuttingWage, kind: 'money', isSummed: true },
  { key: 'additions', label: amounts.additions, kind: 'money', isSummed: true },
  { key: 'deductions', label: amounts.deductions, kind: 'money', isSummed: true },
  { key: 'wage', label: amounts.wage, kind: 'money', isSummed: true },
  { key: 'repayment', label: amounts.repayment, kind: 'money', isSummed: true },
  { key: 'transferred', label: amounts.transferred, kind: 'money', isSummed: true },
]
const advances: ReportColumn[] = [
  { key: 'opening', label: amounts.opening, kind: 'money', isSummed: true },
  { key: 'taken', label: amounts.advanceTaken, kind: 'money', isSummed: true },
  { key: 'repaid', label: amounts.advanceRepaid, kind: 'money', isSummed: true },
  { key: 'closing', label: amounts.advanceLeft, kind: 'money', isSummed: true },
]

const extras: ReportColumn[] = [
  { key: 'times', label: amounts.times, kind: 'number', isSummed: true },
  { key: 'wage_extras', label: amounts.wageExtras, kind: 'money', isSummed: true },
  { key: 'salary_extras', label: amounts.salaryExtras, kind: 'money', isSummed: true },
  { key: 'extras', label: amounts.extras, kind: 'money', isSummed: true },
]
const { directions } = messages.payAdjustment

const toReport = (search: ReportSearch): ReportLink => ({ to: '/reports/wages', search })

export const wagesReport: Report = {
  kind: 'wages',
  title: texts.titles.wages,
  icon: 'people',
  roles: ['finance'],
  searchLabel: texts.searches.wages,
  empty: texts.empties.wages,
  views: [
    {
      by: 'payday',
      label: texts.countings.payday,
      nameLabel: texts.names.payday,
      main: 'wage',
      isDated: true,
      columns: wages,
      open: ({ day }, search) =>
        day
          ? toReport({ ...drillSearch(search, 'document'), period: oneDay(day) })
          : null,
    },
    monthView({ main: 'wage', columns: wages, toReport, next: 'payday' }),
    {
      by: 'worker',
      label: texts.countings.worker,
      nameLabel: texts.names.worker,
      main: 'wage',
      columns: wages,
      open: ({ record_id, name }, search) =>
        record_id
          ? toReport({
              ...drillSearch(search, 'document'),
              of: record_id,
              about: name ?? '',
            })
          : null,
    },
    {
      by: 'document',
      label: texts.countings.document,
      nameLabel: texts.names.document,
      main: 'wage',
      isDated: true,
      columns: wages,
      open: ({ record_id }) =>
        record_id
          ? { to: '/payroll/slips/$slipId', params: { slipId: record_id } }
          : null,
    },
    {
      by: 'advance',
      label: texts.countings.advance,
      nameLabel: texts.names.worker,
      main: 'closing',
      columns: advances,
      open: ({ record_id }) =>
        record_id
          ? { to: '/cash-advances/$workerId', params: { workerId: record_id } }
          : null,
    },
    {
      by: 'kind',
      label: texts.countings.kind,
      nameLabel: texts.names.kind,
      main: 'extras',
      columns: extras,
      unnamed: messages.payAdjustment.noKind,
      detail: ({ tag }) =>
        tag === 'deduction' ? directions.deduction : directions.addition,
      open: () => null,
    },
  ],
  totals: [
    { key: 'extras', label: amounts.extras, kind: 'money' },
    { key: 'wage_extras', label: amounts.wageExtras, kind: 'money' },
    { key: 'salary_extras', label: amounts.salaryExtras, kind: 'money' },
    { key: 'wage', label: amounts.wage, kind: 'money' },
    { key: 'transferred', label: amounts.transferred, kind: 'money' },
    { key: 'unpaid', label: amounts.unpaid, kind: 'money' },
    { key: 'repayment', label: amounts.repayment, kind: 'money' },
    { key: 'new_advances', label: amounts.newAdvances, kind: 'money' },
    { key: 'closing', label: amounts.advanceLeft, kind: 'money' },
    { key: 'taken', label: amounts.advanceTaken, kind: 'money' },
    { key: 'repaid', label: amounts.advanceRepaid, kind: 'money' },
  ],
  note: ({ wage }) => (typeof wage === 'number' ? texts.onlySlips : null),
}
