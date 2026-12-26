import type { Database } from '@/lib/database.types'
import { formatDayAndTime } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { SaleRow } from './sale-requests'
import { SaleStatus } from './sale-status'

const texts = messages.sale

export const nameSale = ({ customer_name, document_number }: SaleRow) =>
  customer_name ?? document_number

export const saleTable: ListTable<SaleRow, Database['public']['Enums']['sale_sort']> = {
  label: texts.receipt,
  name: nameSale,
  detail: ({ customer_name, document_number }) => (customer_name ? document_number : ''),
  badge: ({ status }) => <SaleStatus status={status} />,
  page: ({ id }) => ({ to: '/sales/$saleId', params: { saleId: id } }),
  columns: [
    {
      id: 'date',
      label: messages.stockMovement.date,
      sort: 'newest',
      text: ({ created_at }) => formatDayAndTime(created_at),
    },
    { id: 'store', label: texts.store, text: ({ location_name }) => location_name },
    {
      id: 'method',
      label: texts.payment,
      text: ({ payment_method }) => texts.methods[payment_method],
    },
    {
      id: 'seller',
      label: texts.seller,
      text: ({ created_by_name }) => created_by_name,
    },
    {
      id: 'pieces',
      label: messages.stockMovement.quantity,
      amount: ({ pieces }) => pieces,
    },
    {
      id: 'total',
      label: texts.totalInTable,
      sort: 'total',
      amount: ({ total }) => total,
    },
  ],
}
