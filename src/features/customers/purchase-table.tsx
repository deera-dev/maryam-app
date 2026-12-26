import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { joinFacts, type ListTable, type RowPage } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { PurchaseRow } from './customer-requests'

const texts = messages.customer
const statusColors = {
  new: 'pending',
  packed: 'inProgress',
  sent: 'inProgress',
  received: 'done',
  voided: 'voided',
} as const

export function PurchaseStatus({ order_status, voided_at }: PurchaseRow) {
  const status = voided_at ? 'voided' : order_status
  if (!status) return null
  return (
    <StatusBadge status={statusColors[status]} label={messages.order.statuses[status]} />
  )
}

export function purchasePage(
  { kind, id }: PurchaseRow,
  seesSales: boolean,
): RowPage | null {
  if (kind === 'order') return { to: '/orders/$orderId', params: { orderId: id } }
  if (kind === 'order_return') {
    return { to: '/orders/returns/$returnId', params: { returnId: id } }
  }
  if (!seesSales) return null
  return kind === 'sale'
    ? { to: '/sales/$saleId', params: { saleId: id } }
    : { to: '/sales/returns/$returnId', params: { returnId: id } }
}

export const purchaseTable = (
  seesSales: boolean,
): ListTable<PurchaseRow, Database['public']['Enums']['customer_purchase_sort']> => ({
  label: texts.document,
  name: ({ document_number }) => document_number,
  detail: ({ kind, location_name }) =>
    joinFacts([texts.purchaseKinds[kind], location_name]),
  badge: (purchase) => <PurchaseStatus {...purchase} />,
  page: (purchase) => purchasePage(purchase, seesSales),
  columns: [
    {
      id: 'date',
      label: messages.stockMovement.date,
      sort: 'newest',
      text: ({ happened_on }) => formatDay(happened_on),
    },
    { id: 'pieces', label: messages.order.pieces, amount: ({ pieces }) => pieces },
    {
      id: 'amount',
      label: messages.order.totalInTable,
      sort: 'total',
      amount: ({ amount }) => amount,
    },
    {
      id: 'unpaid',
      label: messages.order.unpaidInTable,
      amount: ({ unpaid }) => unpaid,
    },
  ],
})
