import { Link } from '@tanstack/react-router'
import { formatDayAndTime, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { cardClasses, RecordRow, rowClasses } from '@/shared/records/record-row'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { Order } from './order-requests'

const texts = messages.orderReturn

export function OrderReturns({ returns }: Pick<Order, 'returns'>) {
  if (returns.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.short}</h2>
      <ul aria-label={texts.short} className="flex flex-col gap-3">
        {returns.map(({ id, document_number, total, reason, created_at, pieces }) => (
          <li key={id} className={cardClasses}>
            <Link
              to="/orders/returns/$returnId"
              params={{ returnId: id }}
              className={rowClasses}
            >
              <RecordRow
                name={formatPieces(pieces)}
                detail={joinFacts([
                  document_number,
                  formatRupiah(total),
                  formatDayAndTime(created_at),
                  reason,
                ])}
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
