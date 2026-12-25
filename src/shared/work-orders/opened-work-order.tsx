import { useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { useWorkOrder, type WorkOrder } from './work-order-queries'

export function WorkOrdersLink() {
  return <BackLink to="/cutting/orders">{messages.workOrder.title}</BackLink>
}

export function WorkOrderLink({ order }: { order: WorkOrder }) {
  return (
    <BackLink to="/cutting/orders/$orderId" params={{ orderId: order.id }}>
      {order.code}
    </BackLink>
  )
}

type OpenedWorkOrderProps = { children: (order: WorkOrder) => ReactNode }

export function OpenedWorkOrder({ children }: OpenedWorkOrderProps) {
  const { orderId = '' } = useParams({ strict: false })
  const { data, isError, error, refetch } = useWorkOrder(orderId)

  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={<WorkOrdersLink />} />
  }
  return children(data)
}
