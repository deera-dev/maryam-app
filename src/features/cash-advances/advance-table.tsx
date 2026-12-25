import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { AdvanceRow, AdvanceSort } from './advance-requests'

const texts = messages.cashAdvance

export const advanceTable: ListTable<AdvanceRow, AdvanceSort> = {
  label: messages.worker.title,
  sort: 'name',
  name: ({ worker_code, worker_name }) => `${worker_code} · ${worker_name}`,
  badge: ({ balance }) =>
    balance === 0 ? <StatusBadge status="done" label={texts.statuses.settled} /> : null,
  page: ({ id }) => ({ to: '/cash-advances/$workerId', params: { workerId: id } }),
  columns: [
    {
      id: 'last-moved',
      label: texts.lastMovedOn,
      sort: 'newest',
      text: ({ last_moved_on }) => formatDay(last_moved_on),
      isNamed: true,
    },
    {
      id: 'balance',
      label: texts.leftInTable,
      sort: 'largest',
      amount: ({ balance }) => balance,
    },
  ],
}
