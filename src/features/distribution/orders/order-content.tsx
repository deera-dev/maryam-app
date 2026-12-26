import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { CustomerLink } from '@/shared/customers/customer-link'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { OverLimit } from './order-actions'
import { OrderFacts, OrderStamps } from './order-facts'
import { OrderPayments } from './order-payments'
import { type Order, takeOrderBack, voidOrder } from './order-requests'
import { OrderReturns } from './order-returns'
import { OrderSteps } from './order-steps'
import { OrderedGoods } from './ordered-goods'
import { ShortGoods } from './short-goods'

const texts = messages.order

export function OrderContent({ order }: { order: Order }) {
  const client = useClient()
  const params = { orderId: order.id }
  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      <OrderSteps order={order} />
      <OverLimit order={order} />
      <ShortGoods order={order} />
      {order.status === 'sent' || order.status === 'received' ? (
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to="/print/orders/$orderId" params={params}>
              {messages.delivery.print}
            </Link>
          </Button>
          {order.can_return ? (
            <Button asChild variant="outline">
              <Link to="/orders/$orderId/return" params={params}>
                {messages.orderReturn.record}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
      <OrderedGoods order={order} />
      <OrderReturns returns={order.returns} />
      <OrderPayments order={order} />
      <OrderFacts order={order} />
      <CustomerLink table="sales_orders" documentId={order.id} />
      <OrderStamps order={order} />
      <div className="flex flex-wrap items-start gap-3">
        {order.can_change && order.status === 'new' ? (
          <Button asChild variant="outline">
            <Link to="/orders/$orderId/edit" params={params}>
              {texts.edit}
            </Link>
          </Button>
        ) : null}
        {order.can_take_back ? (
          <VoidRecord
            name="take-order-back"
            title={texts.takeBack}
            body={texts.takeBackBody}
            ownVoidUntil={order.own_take_back_until}
            change={(reason) => takeOrderBack(client, order.id, reason)}
          />
        ) : null}
        {order.can_void ? (
          <VoidRecord
            name="void-order"
            title={texts.void}
            body={texts.voidBody}
            ownVoidUntil={order.own_void_until}
            change={(reason) => voidOrder(client, order.id, reason)}
          />
        ) : null}
      </div>
    </div>
  )
}
