import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { OpenedWorkOrder, WorkOrderLink } from '@/shared/work-orders/opened-work-order'
import type { WorkOrder } from '@/shared/work-orders/work-order-queries'
import { CuttingForm } from './cutting-form'

const texts = messages.workOrder

export function CutOrderPage() {
  return (
    <RoleOnly title={texts.cut} roles={cuttingRecorders}>
      <OpenedWorkOrder>
        {(order) => (
          <ScreenMessage title={texts.cut} back={<WorkOrderLink order={order} />}>
            <CutOrder order={order} />
          </ScreenMessage>
        )}
      </OpenedWorkOrder>
    </RoleOnly>
  )
}

function CutOrder({ order }: { order: WorkOrder }) {
  if (order.status === 'cut') return <p>{messages.error.orderCut}</p>
  if (order.status === 'voided') return <p>{messages.error.orderVoided}</p>
  return (
    <>
      <div className="panel flex flex-col gap-1 p-5">
        <p className="title break-words text-3xl">{order.code}</p>
        <p className="text-muted-foreground">
          {[order.cutter_name, order.main_fabric_name, order.pattern_code]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <CuttingForm order={order} />
    </>
  )
}
