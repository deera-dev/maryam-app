import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { WorkOrderRow } from './work-order-requests'
import { WorkOrderStatus } from './work-order-status'

const texts = messages.workOrder

export const workOrderTable: ListTable<
  WorkOrderRow,
  Database['public']['Enums']['work_order_sort']
> = {
  label: texts.title,
  sort: 'code',
  name: ({ code }) => code,
  detail: ({ main_fabric_name }) => main_fabric_name,
  badge: ({ status }) => <WorkOrderStatus status={status} />,
  page: ({ id }) => ({ to: '/cutting/orders/$orderId', params: { orderId: id } }),
  columns: [
    {
      id: 'date',
      label: texts.date,
      sort: 'newest',
      text: ({ ordered_on }) => formatDay(ordered_on),
    },
    {
      id: 'cutter',
      label: messages.cutter.title,
      text: ({ cutter_name }) => cutter_name,
    },
    { id: 'pattern', label: texts.pattern, text: ({ pattern_code }) => pattern_code },
    {
      id: 'sizes',
      label: messages.size.title,
      text: ({ sizes }) => sizes.map(({ name }) => name).join(', '),
    },
    {
      id: 'sample',
      label: texts.sample,
      text: ({ is_changed }) => texts.samples[is_changed ? 'changed' : 'same'],
    },
  ],
}
