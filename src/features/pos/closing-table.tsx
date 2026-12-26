import type { Database } from '@/lib/database.types'
import { formatDayAndTime } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { ClosingRow } from './closing-requests'
import { ClosingStatus } from './closing-status'

const texts = messages.cashClosing

export const closingTable: ListTable<
  ClosingRow,
  Database['public']['Enums']['cash_closing_sort']
> = {
  label: texts.number,
  name: ({ document_number }) => document_number,
  detail: ({ note }) => note ?? '',
  badge: ({ status }) => <ClosingStatus status={status} />,
  page: ({ id }) => ({ to: '/cash-closings/$closingId', params: { closingId: id } }),
  columns: [
    {
      id: 'date',
      label: messages.stockMovement.date,
      sort: 'newest',
      text: ({ created_at }) => formatDayAndTime(created_at),
    },
    {
      id: 'store',
      label: messages.sale.store,
      text: ({ location_name }) => location_name,
    },
    {
      id: 'seller',
      label: messages.sale.seller,
      text: ({ created_by_name }) => created_by_name,
    },
    {
      id: 'recorded',
      label: texts.recordedInTable,
      amount: ({ recorded_amount }) => recorded_amount,
    },
    {
      id: 'counted',
      label: texts.countedInTable,
      amount: ({ counted_amount }) => counted_amount,
    },
    {
      id: 'difference',
      label: texts.differenceInTable,
      sort: 'difference',
      amount: ({ difference }) => difference,
    },
  ],
}
