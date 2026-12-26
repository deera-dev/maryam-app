import { Link } from '@tanstack/react-router'
import { formatDayAndTime, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { cardClasses, RecordRow, rowClasses } from '@/shared/records/record-row'
import type { Sale } from './sale-requests'

export function SaleReturns({ returns }: Pick<Sale, 'returns'>) {
  if (returns.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="title text-2xl">{messages.salesReturn.title}</h2>
      <ul aria-label={messages.salesReturn.title} className="flex flex-col gap-3">
        {returns.map(({ id, document_number, total, created_at }) => (
          <li key={id} className={cardClasses}>
            <Link
              to="/sales/returns/$returnId"
              params={{ returnId: id }}
              className={rowClasses}
            >
              <RecordRow
                name={formatRupiah(total)}
                detail={joinFacts([document_number, formatDayAndTime(created_at)])}
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
