import { seesMoney, seesSalaries } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { oneDay, oneMonth } from '../report-period'
import { drillSearch, type ReportSearch } from '../report-search'
import type { Report, ReportColumn, ReportLink } from '../report-types'

const texts = messages.report
const { amounts } = texts

const goods: ReportColumn[] = [
  { key: 'amount', label: amounts.sales, kind: 'money', isSummed: true },
  { key: 'cost', label: amounts.soldCost, kind: 'money', isSummed: true },
  { key: 'gross_profit', label: amounts.grossProfit, kind: 'money', isSummed: true },
]
const dated: ReportColumn[] = [
  ...goods,
  { key: 'shipping', label: amounts.shipping, kind: 'money', isSummed: true },
  { key: 'expenses', label: amounts.expenses, kind: 'money', isSummed: true },
  { key: 'net_profit', label: amounts.netProfit, kind: 'money', isSummed: true },
]

const toModels = (search: ReportSearch, change: ReportSearch = {}): ReportLink => ({
  to: '/reports/profit',
  search: { ...drillSearch(search, 'model'), ...change },
})

export const profitReport: Report = {
  kind: 'profit',
  title: texts.titles.profit,
  icon: 'coins',
  roles: 'profit',
  searchLabel: messages.stock.searchCode,
  empty: texts.empties.sales,
  hasPlaces: true,
  views: [
    {
      by: 'month',
      label: texts.countings.month,
      nameLabel: texts.names.month,
      main: 'net_profit',
      isDated: true,
      columns: dated,
      open: ({ day }, search) =>
        day
          ? {
              to: '/reports/profit',
              search: { ...drillSearch(search, 'day'), period: oneMonth(day) },
            }
          : null,
    },
    {
      by: 'day',
      label: texts.countings.day,
      nameLabel: texts.names.day,
      main: 'net_profit',
      isDated: true,
      columns: dated,
      open: ({ day }, search) => (day ? toModels(search, { period: oneDay(day) }) : null),
    },
    {
      by: 'model',
      label: texts.countings.model,
      nameLabel: texts.names.model,
      main: 'gross_profit',
      columns: [
        { key: 'quantity', label: amounts.sold, kind: 'pieces', isSummed: true },
        { key: 'unit_cost', label: texts.recordedCost, kind: 'money' },
        ...goods,
        { key: 'margin', label: amounts.margin, kind: 'percent' },
      ],
      open: ({ record_id }) =>
        record_id
          ? {
              to: '/products/$modelId',
              params: { modelId: record_id },
              search: { tab: 'cost' },
            }
          : null,
    },
  ],
  totals: [
    { key: 'net_profit', label: amounts.netProfit, kind: 'money' },
    {
      key: 'gross_profit',
      label: amounts.grossProfit,
      kind: 'money',
      open: (search) => toModels(search),
    },
    {
      key: 'amount',
      label: amounts.sales,
      kind: 'money',
      open: (search) => ({
        to: '/reports/sales',
        search: drillSearch(search, 'document'),
      }),
    },
    {
      key: 'cost',
      label: amounts.soldCost,
      kind: 'money',
      open: (search) => toModels(search),
    },
    { key: 'shipping', label: amounts.shipping, kind: 'money' },
    {
      key: 'expenses',
      label: amounts.expenses,
      kind: 'money',
      open: ({ period }, brand) =>
        seesMoney(brand)
          ? {
              to: '/reports/cash',
              search: { by: 'category', sort: 'expenses', ...(period ? { period } : {}) },
            }
          : null,
    },
  ],
  note: ({ uncosted, expenses }, brand) => {
    const notes = [
      uncosted ? texts.uncosted.replace('{amount}', formatPieces(uncosted)) : null,
      typeof expenses === 'number' ? texts.expensesHint : null,
      texts.recordedCostHint,
      typeof expenses === 'number' && !seesSalaries(brand) ? texts.withoutSalaries : null,
    ]
    return notes.filter(Boolean).join(' ') || null
  },
}
