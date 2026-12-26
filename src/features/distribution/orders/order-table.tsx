import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { OrderRow } from './order-requests'
import { OrderStatus } from './order-status'

const texts = messages.order

export function describeRegion({ kind, region }: Pick<OrderRow, 'kind' | 'region'>) {
  return region ?? texts.kinds[kind]
}

export const orderTable: ListTable<
  OrderRow,
  Database['public']['Enums']['sales_order_sort']
> = {
  label: texts.title,
  sort: 'customer',
  name: ({ customer_name }) => customer_name,
  detail: (order) => joinFacts([order.document_number, describeRegion(order)]),
  badge: ({ status }) => <OrderStatus status={status} />,
  page: ({ id }) => ({ to: '/orders/$orderId', params: { orderId: id } }),
  columns: [
    {
      id: 'date',
      label: texts.date,
      sort: 'newest',
      text: ({ ordered_on }) => formatDay(ordered_on),
    },
    { id: 'quantity', label: texts.pieces, amount: ({ quantity }) => quantity },
    {
      id: 'total',
      label: texts.totalInTable,
      sort: 'total',
      amount: ({ total_price }) => total_price,
    },
    { id: 'unpaid', label: texts.unpaidInTable, amount: ({ unpaid }) => unpaid },
  ],
}
