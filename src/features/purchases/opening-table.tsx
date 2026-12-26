import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { Opening } from './purchase-requests'

const texts = messages.openingMaterial

export function OpeningBadge({ opening }: { opening: Opening }) {
  if (opening.voided_at) return <StatusBadge status="voided" />
  return opening.unpriced > 0 ? (
    <StatusBadge
      status="pending"
      label={texts.unpricedLeft.replace('{amount}', String(opening.unpriced))}
    />
  ) : null
}

export const openingTable: ListTable<
  Opening,
  Database['public']['Enums']['purchase_sort']
> = {
  label: messages.receiveFabric.fabric,
  name: ({ names }) => names,
  detail: ({ document_number }) => document_number,
  badge: (opening) => <OpeningBadge opening={opening} />,
  page: ({ id }) => ({ to: '/purchases/$purchaseId', params: { purchaseId: id } }),
  columns: [
    {
      id: 'day',
      label: texts.day,
      sort: 'newest',
      text: ({ counted_on }) => formatDay(counted_on),
    },
    {
      id: 'lines',
      label: texts.lines,
      sort: 'quantity',
      amount: ({ lines }) => lines,
    },
    {
      id: 'value',
      label: texts.valueInTable,
      sort: 'price',
      amount: ({ total_price }) => total_price,
    },
    {
      id: 'by',
      label: messages.cash.recordedBy,
      text: ({ created_by_name }) => created_by_name ?? '-',
    },
  ],
}
