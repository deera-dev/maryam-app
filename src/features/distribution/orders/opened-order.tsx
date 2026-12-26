import { useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import type { Order } from './order-requests'
import { useOrder } from './use-order'

export function OrdersLink() {
  return <BackLink to="/orders">{messages.order.title}</BackLink>
}

export function OrderLink({ order }: { order: Order }) {
  return (
    <BackLink to="/orders/$orderId" params={{ orderId: order.id }}>
      {order.document_number}
    </BackLink>
  )
}

export function OpenedOrder({ children }: { children: (order: Order) => ReactNode }) {
  const { orderId = '' } = useParams({ strict: false })
  const { data, isError, error, refetch } = useOrder(orderId)

  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={<OrdersLink />} />
  }
  return children(data)
}
