import { useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import type { Delivery } from './delivery-requests'
import { useDelivery } from './use-delivery'

export function DeliveriesLink() {
  return <BackLink to="/deliveries">{messages.delivery.title}</BackLink>
}

export function DeliveryLink({ delivery }: { delivery: Delivery }) {
  return (
    <BackLink to="/deliveries/$deliveryId" params={{ deliveryId: delivery.id }}>
      {delivery.document_number}
    </BackLink>
  )
}

type OpenedDeliveryProps = { children: (delivery: Delivery) => ReactNode }

export function OpenedDelivery({ children }: OpenedDeliveryProps) {
  const { deliveryId = '' } = useParams({ strict: false })
  const { data, isError, error, refetch } = useDelivery(deliveryId)

  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={<DeliveriesLink />} />
  }
  return children(data)
}
