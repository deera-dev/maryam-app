import { formatDayAndTime } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { QuantitySort } from '@/shared/stock/movement-queries'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { OpeningRow } from './opening-requests'

export const openingTable: ListTable<OpeningRow, QuantitySort> = {
  label: messages.cutting.code,
  sort: 'code',
  name: ({ model_code, period_label }) => joinFacts([model_code, period_label]),
  badge: ({ status }) => (status === 'voided' ? <StatusBadge status="voided" /> : null),
  page: ({ id }) => ({ to: '/stock/openings/$openingId', params: { openingId: id } }),
  columns: [
    {
      id: 'place',
      label: messages.location.title,
      text: ({ location_name }) => location_name,
    },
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
    {
      id: 'quantity',
      label: messages.stockMovement.quantity,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
    },
  ],
}
