import type { Database } from '@/lib/database.types'
import { formatDayAndTime } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { OrderReturnRow } from './order-return-requests'

const texts = messages.orderReturn

export const orderReturnTable: ListTable<
  OrderReturnRow,
  Database['public']['Enums']['sale_sort']
> = {
  label: texts.number,
  name: ({ document_number }) => document_number,
  detail: ({ customer_name }) => customer_name,
  badge: ({ voided_at }) => (voided_at ? <StatusBadge status="voided" /> : null),
  page: ({ id }) => ({ to: '/orders/returns/$returnId', params: { returnId: id } }),
  columns: [
    {
      id: 'date',
      label: messages.stockMovement.date,
      sort: 'newest',
      text: ({ created_at }) => formatDayAndTime(created_at),
    },
    { id: 'order', label: texts.fromOrder, text: ({ order_number }) => order_number },
    { id: 'reason', label: texts.reason, text: ({ reason }) => reason },
    {
      id: 'pieces',
      label: messages.stockMovement.quantity,
      amount: ({ pieces }) => pieces,
    },
    {
      id: 'total',
      label: texts.billDownInTable,
      sort: 'total',
      amount: ({ total }) => total,
    },
  ],
}
