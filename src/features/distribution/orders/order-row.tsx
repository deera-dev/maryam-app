import { Link } from '@tanstack/react-router'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { OrderRow } from './order-requests'
import { OrderStatus } from './order-status'
import { describeRegion } from './order-table'

const texts = messages.order

export function OrderListRow({ order }: { order: OrderRow }) {
  return (
    <Link to="/orders/$orderId" params={{ orderId: order.id }} className={rowClasses}>
      <RecordRow
        name={order.customer_name}
        detail={joinFacts([
          order.document_number,
          describeRegion(order),
          formatDay(order.ordered_on),
          formatPieces(order.quantity),
          formatRupiah(order.total_price),
          order.status === 'voided' ? null : texts.payments[order.payment_status],
        ])}
        badge={<OrderStatus status={order.status} />}
      />
    </Link>
  )
}
