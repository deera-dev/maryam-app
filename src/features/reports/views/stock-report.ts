import { messages } from '@/shared/messages'
import { drillSearch } from '../report-search'
import type { Report, ReportColumn } from '../report-types'

const texts = messages.report
const { amounts } = texts

const columns: ReportColumn[] = [
  { key: 'opening', label: amounts.opening, kind: 'pieces', isSummed: true },
  { key: 'came_in', label: amounts.cameIn, kind: 'pieces', isSummed: true },
  { key: 'went_out', label: amounts.wentOut, kind: 'pieces', isSummed: true },
  { key: 'closing', label: amounts.closing, kind: 'pieces', isSummed: true },
  { key: 'price_value', label: amounts.priceValue, kind: 'money', isSummed: true },
  { key: 'cost_value', label: amounts.costValue, kind: 'money', isSummed: true },
]

export const stockReport: Report = {
  kind: 'stock',
  title: texts.titles.stock,
  icon: 'warehouse',
  roles: ['finance'],
  searchLabel: messages.stock.searchCode,
  empty: texts.empties.stock,
  hasPlaces: true,
  views: [
    {
      by: 'place',
      label: texts.countings.place,
      nameLabel: texts.names.place,
      main: 'closing',
      columns,
      open: ({ record_id }, search) =>
        record_id
          ? {
              to: '/reports/stock',
              search: { ...drillSearch(search, 'model'), place: record_id },
            }
          : null,
    },
    {
      by: 'model',
      label: texts.countings.model,
      nameLabel: texts.names.model,
      main: 'closing',
      columns,
      open: ({ record_id }) =>
        record_id ? { to: '/products/$modelId', params: { modelId: record_id } } : null,
    },
  ],
  totals: [
    { key: 'closing', label: amounts.closing, kind: 'pieces' },
    { key: 'price_value', label: amounts.priceValue, kind: 'money' },
    { key: 'cost_value', label: amounts.costValue, kind: 'money' },
    { key: 'came_in', label: amounts.cameIn, kind: 'pieces' },
    { key: 'went_out', label: amounts.wentOut, kind: 'pieces' },
  ],
}
