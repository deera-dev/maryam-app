import { formatDay, formatRupiah } from '@/shared/format'
import { sizeColumn } from '@/shared/list/goods-columns'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { RecordTable } from '@/shared/list/record-table'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { PayItem, PayItemKind } from './payroll-requests'
import { type PayItemsOf, usePayItems } from './use-pay-items'

const texts = messages.payroll
const taken = new Set<PayItemKind>([
  'deduction',
  'defect',
  'cutting_deduction',
  'wage_correction_deduction',
])

function describeNote({ kind, model_code, detail }: PayItem) {
  if (model_code) return null
  return kind === 'cutting' && detail
    ? messages.cuttingWage.spreads.replace('{amount}', detail)
    : detail
}

const itemTable: ListTable<PayItem, never> = {
  label: texts.items,
  name: ({ kind, title }) =>
    kind === 'card' ? (title ?? '') : joinFacts([texts.kinds[kind], title]),
  badge: ({ fits }) =>
    fits ? null : <StatusBadge status="pending" label={texts.waitsNext} />,
  page: ({ kind, id }) =>
    kind === 'card' ? { to: '/sewing-cards/$cardId', params: { cardId: id } } : null,
  columns: [
    { id: 'day', label: messages.stockMovement.date, text: ({ day }) => formatDay(day) },
    {
      id: 'note',
      label: messages.purchase.noteShort,
      text: describeNote,
      hasOwnLine: true,
    },
    { id: 'code', label: messages.cutting.code, text: ({ model_code }) => model_code },
    {
      id: 'unit-wage',
      label: messages.sewingCard.wage,
      text: ({ unit_wage }) => (unit_wage === null ? null : formatRupiah(unit_wage)),
      isNamed: true,
    },
    sizeColumn({ text: ({ size_name }) => size_name }),
    { id: 'pieces', label: texts.pieces, amount: ({ quantity }) => quantity },
    {
      id: 'amount',
      label: texts.amountInTable,
      amount: ({ kind, amount }) => (taken.has(kind) ? -amount : amount),
    },
  ],
}

export function PayItems(props: PayItemsOf) {
  const items = usePayItems(props)

  if (items.data === undefined) {
    return items.isError ? (
      <RetryMessage error={items.error} onRetry={() => items.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (items.data.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.items}</h2>
      <RecordTable label={texts.items} rows={items.data} table={itemTable} />
    </section>
  )
}
