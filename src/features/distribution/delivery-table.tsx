import type { Database } from '@/lib/database.types'
import { formatDayAndTime } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { DeliveryRow } from './delivery-requests'
import { DeliveryStatus } from './delivery-status'
import { describeRoute } from './describe-delivery'

export const deliveryTable: ListTable<
  DeliveryRow,
  Database['public']['Enums']['quantity_sort']
> = {
  label: messages.delivery.title,
  name: describeRoute,
  detail: ({ document_number }) => document_number,
  badge: ({ status }) => <DeliveryStatus status={status} />,
  page: ({ id }) => ({ to: '/deliveries/$deliveryId', params: { deliveryId: id } }),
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
    {
      id: 'quantity',
      label: messages.stockMovement.quantity,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
    },
  ],
}
