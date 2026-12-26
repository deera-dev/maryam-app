import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { getBuyerId } from '@/shared/customers/customer-requests'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { OpenedOrder, OrderLink } from './opened-order'
import { OrderFields } from './order-fields'
import { OrderForm } from './order-form'
import { getOrder, type Order } from './order-requests'
import { orderKeepers } from './order-roles'
import { toOrderInput } from './order-start'

const texts = messages.order

export function EditOrderPage() {
  return (
    <RoleOnly title={texts.edit} roles={orderKeepers}>
      <OpenedOrder>
        {(order) => (
          <ScreenMessage title={texts.edit} back={<OrderLink order={order} />}>
            {order.status === 'new' ? (
              <EditedOrder order={order} />
            ) : (
              <p>{texts.locked}</p>
            )}
          </ScreenMessage>
        )}
      </OpenedOrder>
    </RoleOnly>
  )
}

function EditedOrder({ order }: { order: Order }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return (
    <OrderForm
      orderId={order.id}
      load={async () => {
        const [latest, customerId] = await Promise.all([
          getOrder(client, order.id),
          getBuyerId(client, 'sales_orders', order.id),
        ])
        return toOrderInput(latest ?? order, customerId)
      }}
      onSaved={async (orderId) => {
        await refreshRecords(queryClient)
        await navigate({ to: '/orders/$orderId', params: { orderId }, replace: true })
      }}
    >
      {(form) => <OrderFields form={form} orderId={order.id} />}
    </OrderForm>
  )
}
