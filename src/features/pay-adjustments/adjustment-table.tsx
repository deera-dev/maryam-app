import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { AdjustmentActions, AdjustmentStatusBadge } from './adjustment-actions'
import type { Adjustment, AdjustmentSort } from './adjustment-requests'

const texts = messages.payAdjustment

export const adjustmentTable: ListTable<Adjustment, AdjustmentSort> = {
  label: messages.worker.title,
  sort: 'name',
  name: ({ worker_code, worker_name }) => `${worker_code} · ${worker_name}`,
  badge: ({ status }) => <AdjustmentStatusBadge status={status} />,
  page: () => null,
  action: (adjustment) => <AdjustmentActions adjustment={adjustment} />,
  columns: [
    {
      id: 'kind',
      label: texts.kind,
      text: ({ kind_name }) => kind_name,
    },
    {
      id: 'reason',
      label: texts.reason,
      text: ({ reason }) => reason,
      hasOwnLine: true,
    },
    {
      id: 'day',
      label: texts.day,
      sort: 'newest',
      text: ({ occurred_on }) => formatDay(occurred_on),
    },
    {
      id: 'recorder',
      label: messages.supplyUsage.recordedBy,
      text: ({ recorded_by_name }) => recorded_by_name,
    },
    {
      id: 'void-reason',
      label: texts.voidReason,
      text: ({ void_reason }) => void_reason,
      isNamed: true,
    },
    {
      id: 'amount',
      label: texts.amountInTable,
      sort: 'amount',
      amount: ({ direction, amount }) => (direction === 'addition' ? amount : -amount),
      isSigned: true,
    },
  ],
}
