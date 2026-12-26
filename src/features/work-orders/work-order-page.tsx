import { RecordHistory } from '@/shared/history/record-history'
import { messages } from '@/shared/messages'
import { workOrderReaders } from '@/shared/product-models/model-roles'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Tabs } from '@/shared/ui/tabs'
import { OpenedWorkOrder, WorkOrdersLink } from '@/shared/work-orders/opened-work-order'
import { WorkOrderContent } from './work-order-content'
import { workOrderHistory } from './work-order-history'
import { WorkOrderStatus } from './work-order-status'

export function WorkOrderPage() {
  return (
    <RoleOnly title={messages.workOrder.title} roles={workOrderReaders}>
      <OpenedWorkOrder>
        {(order) => (
          <section className="flex flex-col gap-4 pb-6">
            <ScreenHeader title={order.code} isRecord back={<WorkOrdersLink />}>
              <p>{[order.main_fabric_name, order.cutter_name].join(' · ')}</p>
              <WorkOrderStatus status={order.status} />
            </ScreenHeader>
            <Tabs
              tabs={[
                {
                  id: 'content',
                  label: messages.settings.content,
                  content: <WorkOrderContent order={order} />,
                },
                {
                  id: 'history',
                  label: messages.history.title,
                  content: (
                    <RecordHistory
                      table="work_orders"
                      recordId={order.id}
                      tables={workOrderHistory}
                    />
                  ),
                },
              ]}
            />
          </section>
        )}
      </OpenedWorkOrder>
    </RoleOnly>
  )
}
