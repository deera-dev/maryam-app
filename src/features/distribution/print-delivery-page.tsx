import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { stockReaders } from '@/shared/stock/stock-roles'
import { DeliveryLink, OpenedDelivery } from './opened-delivery'
import { PrintDelivery } from './print-delivery'

export function PrintDeliveryPage() {
  return (
    <RoleOnly title={messages.delivery.print} roles={stockReaders}>
      <OpenedDelivery>
        {(delivery) => (
          <PrintDelivery
            back={<DeliveryLink delivery={delivery} />}
            paper={{
              number: delivery.document_number,
              sentAt: delivery.created_at,
              from: delivery.from_name,
              to: [delivery.to_name],
              address: delivery.to_address,
              models: delivery.models,
              quantity: delivery.quantity,
              notes: [delivery.note],
            }}
          />
        )}
      </OpenedDelivery>
    </RoleOnly>
  )
}
