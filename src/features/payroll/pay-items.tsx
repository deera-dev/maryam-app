import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { cardClasses, cardListClasses, rowClasses } from '@/shared/records/record-row'
import { RetryMessage } from '@/shared/retry-message'
import type { PayItem, PayItemKind } from './payroll-requests'
import { type PayItemsOf, usePayItems } from './use-pay-items'

const texts = messages.payroll
const takenKinds = new Set<PayItemKind>(['deduction', 'defect', 'cutting_deduction'])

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
      <ul aria-label={texts.items} className={cardListClasses}>
        {items.data.map((item) => (
          <li key={item.id} className={cardClasses}>
            {item.kind === 'card' ? (
              <Link
                to="/sewing-cards/$cardId"
                params={{ cardId: item.id }}
                className={rowClasses}
              >
                <ItemText item={item} />
              </Link>
            ) : (
              <div className={cn(rowClasses, 'hover:bg-transparent')}>
                <ItemText item={item} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function describe({ kind, detail, quantity, unit_wage, day, fits }: PayItem) {
  return [
    kind === 'cutting' && detail
      ? messages.cuttingWage.spreads.replace('{amount}', detail)
      : detail,
    quantity &&
      (unit_wage
        ? `${formatNumber(quantity)} × ${formatRupiah(unit_wage)}`
        : messages.cutting.pieces.replace('{amount}', formatNumber(quantity))),
    formatDay(day),
    fits ? null : texts.waitsNext,
  ]
    .filter(Boolean)
    .join(' · ')
}

function ItemText({ item }: { item: PayItem }) {
  const isTaken = takenKinds.has(item.kind)
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg leading-tight">
          {item.kind === 'card' ? item.title : texts.kinds[item.kind]}
          {item.kind !== 'card' && item.title ? ` · ${item.title}` : ''}
        </span>
        <span className="break-words text-muted-foreground">{describe(item)}</span>
      </span>
      <span
        className={cn(
          'shrink-0 font-bold text-lg',
          !item.fits && 'text-muted-foreground line-through',
        )}
      >
        {formatRupiah(isTaken ? -item.amount : item.amount)}
      </span>
    </>
  )
}
