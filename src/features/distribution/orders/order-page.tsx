import { RecordHistory } from '@/shared/history/record-history'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { orderReaders } from '@/shared/stock/stock-roles'
import { Tabs } from '@/shared/ui/tabs'
import { OpenedOrder, OrdersLink } from './opened-order'
import { OrderContent } from './order-content'
import { orderHistory } from './order-history'
import { OrderStatus } from './order-status'
import { describeRegion } from './order-table'

const texts = messages.order

export function OrderPage() {
  return (
    <RoleOnly title={texts.title} roles={orderReaders}>
      <OpenedOrder>
        {(order) => (
          <section className="flex flex-col gap-4 pb-6">
            <ScreenHeader title={order.customer_name} isRecord back={<OrdersLink />}>
              <p>{joinFacts([order.document_number, describeRegion(order)])}</p>
              <OrderStatus status={order.status} />
            </ScreenHeader>
            <Tabs
              tabs={[
                {
                  id: 'content',
                  label: messages.settings.content,
                  content: <OrderContent order={order} />,
                },
                {
                  id: 'history',
                  label: messages.history.title,
                  content: (
                    <RecordHistory
                      table="sales_orders"
                      recordId={order.id}
                      tables={orderHistory}
                    />
                  ),
                },
              ]}
            />
          </section>
        )}
      </OpenedOrder>
    </RoleOnly>
  )
}
