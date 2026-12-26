import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { orderReaders } from '@/shared/stock/stock-roles'
import { PrintDelivery } from '../print-delivery'
import { OpenedOrder, OrderLink } from './opened-order'

const texts = messages.order

export function PrintOrderPage() {
  return (
    <RoleOnly title={messages.delivery.print} roles={orderReaders}>
      <OpenedOrder>
        {(order) => {
          const back = <OrderLink order={order} />
          return order.sent_at && order.delivery_number ? (
            <PrintDelivery
              back={back}
              paper={{
                number: order.delivery_number,
                sentAt: order.sent_at,
                from: order.location_name,
                to: [order.customer_name, order.region, order.phone],
                address: order.address,
                models: order.models,
                quantity: order.quantity,
                notes: [
                  `${texts.number}: ${order.document_number}`,
                  joinFacts([order.courier, order.tracking_number]),
                  order.note,
                ],
              }}
            />
          ) : (
            <ScreenMessage
              title={messages.delivery.print}
              body={texts.notSentYet}
              back={back}
            />
          )
        }}
      </OpenedOrder>
    </RoleOnly>
  )
}
