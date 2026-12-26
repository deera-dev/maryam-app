import type { Database } from '@/lib/database.types'
import { formatDayAndTime } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { ReturnRow } from './return-requests'

const texts = messages.salesReturn

export const returnTable: ListTable<ReturnRow, Database['public']['Enums']['sale_sort']> =
  {
    label: texts.number,
    name: ({ document_number }) => document_number,
    detail: ({ customer_name }) => customer_name ?? '',
    badge: ({ voided_at }) => (voided_at ? <StatusBadge status="voided" /> : null),
    page: ({ id }) => ({ to: '/sales/returns/$returnId', params: { returnId: id } }),
    columns: [
      {
        id: 'date',
        label: messages.stockMovement.date,
        sort: 'newest',
        text: ({ created_at }) => formatDayAndTime(created_at),
      },
      { id: 'sale', label: texts.fromSale, text: ({ sale_number }) => sale_number },
      {
        id: 'store',
        label: messages.sale.store,
        text: ({ location_name }) => location_name,
      },
      {
        id: 'pieces',
        label: messages.stockMovement.quantity,
        amount: ({ pieces }) => pieces,
      },
      {
        id: 'total',
        label: texts.moneyBackInTable,
        sort: 'total',
        amount: ({ total }) => total,
      },
    ],
  }
