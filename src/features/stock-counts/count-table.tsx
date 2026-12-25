import type { Database } from '@/lib/database.types'
import { formatDayAndTime } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { StockCountRow } from './count-requests'
import { CountStatus } from './count-status'

const texts = messages.stockCount

export const countTable: ListTable<
  StockCountRow,
  Database['public']['Enums']['stock_count_sort']
> = {
  label: messages.location.title,
  name: ({ location_name }) => location_name,
  detail: ({ document_number }) => document_number,
  badge: ({ status }) => <CountStatus status={status} />,
  page: ({ id }) => ({ to: '/stock/counts/$countId', params: { countId: id } }),
  columns: [
    {
      id: 'date',
      label: messages.stockMovement.date,
      sort: 'newest',
      text: ({ created_at }) => formatDayAndTime(created_at),
    },
    {
      id: 'recorder',
      label: messages.supplyUsage.recordedBy,
      text: ({ created_by_name }) => created_by_name,
    },
    { id: 'models', label: texts.modelCount, amount: ({ model_count }) => model_count },
    {
      id: 'difference',
      label: texts.difference,
      sort: 'difference',
      amount: ({ status, difference }) => (status === 'finished' ? difference : null),
    },
  ],
}
