import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { OrderStatusName, PaymentStatus } from './order-requests'

const badges = {
  new: 'pending',
  packed: 'inProgress',
  sent: 'inProgress',
  received: 'done',
  voided: 'voided',
} as const
const paymentBadges = { unpaid: 'pending', partly_paid: 'pending', paid: 'done' } as const

export function OrderStatus({ status }: { status: OrderStatusName }) {
  return <StatusBadge status={badges[status]} label={messages.order.statuses[status]} />
}

export function OrderPaymentStatus({ status }: { status: PaymentStatus }) {
  return (
    <StatusBadge status={paymentBadges[status]} label={messages.order.payments[status]} />
  )
}
