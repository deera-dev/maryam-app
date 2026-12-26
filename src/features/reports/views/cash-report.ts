import { messages } from '@/shared/messages'
import { moneySourcePage } from '@/shared/money/money-source-page'
import type { ReportRow } from '../report-requests'
import { drillSearch, type ReportSearch } from '../report-search'
import type { Report, ReportColumn, ReportLink } from '../report-types'
import { dayView, monthView } from './period-views'

const texts = messages.report
const { amounts } = texts

const moneyIn: ReportColumn = {
  key: 'money_in',
  label: amounts.moneyIn,
  kind: 'money',
  isSummed: true,
}
const moneyOut: ReportColumn = {
  key: 'money_out',
  label: amounts.moneyOut,
  kind: 'money',
  isSummed: true,
}
const net: ReportColumn = {
  key: 'net',
  label: amounts.net,
  kind: 'money',
  isSummed: true,
}
const expenses: ReportColumn = {
  key: 'expenses',
  label: amounts.expenses,
  kind: 'money',
  isSummed: true,
}
const flows = [moneyIn, moneyOut, expenses, net]

const toReport = (search: ReportSearch): ReportLink => ({ to: '/reports/cash', search })
const toRecords = ({ record_id, name }: ReportRow, search: ReportSearch) =>
  record_id
    ? toReport({ ...drillSearch(search, 'document'), of: record_id, about: name ?? '' })
    : null

export const cashReport: Report = {
  kind: 'cash',
  title: texts.titles.cash,
  icon: 'wallet',
  roles: 'money',
  searchLabel: texts.searches.cash,
  empty: texts.empties.cash,
  views: [
    {
      by: 'category',
      label: texts.countings.category,
      nameLabel: texts.names.category,
      main: 'net',
      usualSort: 'name',
      moreSorts: [expenses],
      columns: [moneyIn, moneyOut, net],
      open: toRecords,
    },
    dayView({ main: 'net', columns: flows, toReport, next: 'document' }),
    monthView({ main: 'net', columns: flows, toReport, next: 'day' }),
    {
      by: 'account',
      label: texts.countings.account,
      nameLabel: texts.names.account,
      main: 'closing',
      columns: [
        { key: 'opening', label: amounts.opening, kind: 'money', isSummed: true },
        moneyIn,
        moneyOut,
        { key: 'closing', label: amounts.balance, kind: 'money', isSummed: true },
      ],
      open: toRecords,
    },
    {
      by: 'document',
      label: texts.countings.record,
      nameLabel: texts.names.document,
      main: 'net',
      isDated: true,
      columns: [moneyIn, moneyOut, net],
      open: ({ record_kind, record_id }) =>
        record_id ? moneySourcePage(record_kind, record_id) : null,
    },
  ],
  totals: [
    { key: 'net', label: amounts.net, kind: 'money' },
    { key: 'closing', label: amounts.balance, kind: 'money' },
    { key: 'money_in', label: amounts.moneyIn, kind: 'money' },
    { key: 'money_out', label: amounts.moneyOut, kind: 'money' },
    { key: 'expenses', label: amounts.expenses, kind: 'money' },
  ],
  note: ({ without_salaries }) => (without_salaries ? texts.withoutStaffMoney : null),
}
