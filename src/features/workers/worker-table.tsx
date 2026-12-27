import type { Database } from '@/lib/database.types'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'
import type { WorkerRow } from './worker-requests'

const texts = messages.worker

export function describeKinds({
  does_cutting,
  does_sewing,
  does_finishing,
  makes_samples,
}: WorkerRow) {
  return joinFacts([
    does_cutting && texts.kinds.cutting,
    does_sewing && texts.kinds.sewing,
    does_finishing && texts.kinds.finishing,
    makes_samples && texts.kinds.samples,
  ])
}

export const workerTable: ListTable<
  WorkerRow,
  Database['public']['Enums']['worker_sort']
> = {
  label: texts.title,
  sort: 'name',
  name: ({ name }) => name,
  badge: ({ archived_at }) => (archived_at ? <ArchivedBadge /> : null),
  page: ({ id }) => ({ to: '/workers/$workerId', params: { workerId: id } }),
  columns: [
    {
      id: 'code',
      label: texts.code,
      sort: 'code',
      text: ({ code }) => code,
      isNamed: true,
    },
    {
      id: 'kinds',
      label: texts.kind,
      text: describeKinds,
    },
    { id: 'phone', label: texts.phone, text: ({ phone }) => phone },
    {
      id: 'advance',
      label: messages.cashAdvance.leftInTable,
      sort: 'largest_advance',
      amount: ({ advance }) => advance || null,
    },
  ],
}
