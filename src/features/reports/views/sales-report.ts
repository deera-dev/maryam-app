import { messages } from '@/shared/messages'
import { oneDay, oneMonth } from '../report-period'
import type { ReportRow } from '../report-requests'
import { drillSearch, type ReportSearch } from '../report-search'
import type { Report, ReportColumn, ReportLink } from '../report-types'

const texts = messages.report
const { amounts } = texts

const columns: ReportColumn[] = [
  {
    key: 'quantity',
    label: amounts.pieces,
    kind: 'pieces',
    isSummed: true,
    isPlain: true,
  },
  { key: 'discount', label: amounts.discount, kind: 'money', isSummed: true },
  { key: 'shipping', label: amounts.shipping, kind: 'money', isSummed: true },
  { key: 'amount', label: amounts.sales, kind: 'money', isSummed: true },
]
const counted: ReportColumn[] = [
  { key: 'documents', label: amounts.documents, kind: 'documents', isPlain: true },
  ...columns,
]

function openDocument({ record_kind, record_id }: ReportRow): ReportLink | null {
  if (!record_id) return null
  if (record_kind === 'sales_order') {
    return { to: '/orders/$orderId', params: { orderId: record_id } }
  }
  if (record_kind === 'order_return') {
    return { to: '/orders/returns/$returnId', params: { returnId: record_id } }
  }
  if (record_kind === 'sales_return') {
    return { to: '/sales/returns/$returnId', params: { returnId: record_id } }
  }
  return record_kind === 'sale'
    ? { to: '/sales/$saleId', params: { saleId: record_id } }
    : null
}

const toDocuments = (search: ReportSearch, change: ReportSearch): ReportLink => ({
  to: '/reports/sales',
  search: { ...drillSearch(search, 'document'), ...change },
})

export const salesReport: Report = {
  kind: 'sales',
  title: texts.titles.sales,
  icon: 'receipt',
  roles: ['finance'],
  searchLabel: texts.searches.sales,
  empty: texts.empties.sales,
  hasPlaces: true,
  views: [
    {
      by: 'day',
      label: texts.countings.day,
      nameLabel: texts.names.day,
      main: 'amount',
      isDated: true,
      columns: counted,
      open: ({ day }, search) =>
        day ? toDocuments(search, { period: oneDay(day) }) : null,
    },
    {
      by: 'month',
      label: texts.countings.month,
      nameLabel: texts.names.month,
      main: 'amount',
      isDated: true,
      columns: counted,
      open: ({ day }, search) =>
        day
          ? {
              to: '/reports/sales',
              search: { ...drillSearch(search, 'day'), period: oneMonth(day) },
            }
          : null,
    },
    {
      by: 'place',
      label: texts.countings.place,
      nameLabel: texts.names.place,
      main: 'amount',
      columns: counted,
      open: ({ record_id }, search) =>
        record_id ? toDocuments(search, { place: record_id }) : null,
    },
    {
      by: 'model',
      label: texts.countings.model,
      nameLabel: texts.names.model,
      main: 'amount',
      columns,
      open: ({ record_id, name }, search) =>
        record_id ? toDocuments(search, { of: record_id, about: name ?? '' }) : null,
    },
    {
      by: 'document',
      label: texts.countings.document,
      nameLabel: texts.names.document,
      main: 'amount',
      isDated: true,
      columns,
      open: openDocument,
    },
  ],
  totals: [
    { key: 'amount', label: amounts.sales, kind: 'money' },
    { key: 'quantity', label: amounts.pieces, kind: 'pieces' },
    { key: 'discount', label: amounts.discount, kind: 'money' },
    { key: 'shipping', label: amounts.shipping, kind: 'money' },
  ],
}
