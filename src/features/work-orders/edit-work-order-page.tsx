import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { OpenedWorkOrder, WorkOrderLink } from '@/shared/work-orders/opened-work-order'
import { getWorkOrder, type WorkOrder } from '@/shared/work-orders/work-order-queries'
import { WorkOrderFields } from './work-order-fields'
import { WorkOrderForm } from './work-order-form'
import { toInput } from './work-order-start'

const texts = messages.workOrder

export function EditWorkOrderPage() {
  return (
    <RoleOnly title={texts.edit} roles={cuttingRecorders}>
      <OpenedWorkOrder>
        {(order) => (
          <ScreenMessage title={texts.edit} back={<WorkOrderLink order={order} />}>
            {order.status === 'uncut' ? (
              <EditedOrder order={order} />
            ) : (
              <p>
                {order.status === 'cut'
                  ? messages.error.orderCut
                  : messages.error.orderVoided}
              </p>
            )}
          </ScreenMessage>
        )}
      </OpenedWorkOrder>
    </RoleOnly>
  )
}

function EditedOrder({ order }: { order: WorkOrder }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return (
    <WorkOrderForm
      orderId={order.id}
      load={async () => toInput((await getWorkOrder(client, order.id)) ?? order)}
      onSaved={async (orderId) => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/cutting/orders/$orderId',
          params: { orderId },
          replace: true,
        })
      }}
    >
      {(form, orderId) => <WorkOrderFields form={form} orderId={orderId} />}
    </WorkOrderForm>
  )
}
