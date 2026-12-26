import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { PaperSheet, workOrderPaper } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { workOrderReaders } from '@/shared/product-models/model-roles'
import { useProductPhoto } from '@/shared/product-models/product-photo'
import { RoleOnly } from '@/shared/records/role-only'
import { OpenedWorkOrder, WorkOrderLink } from '@/shared/work-orders/opened-work-order'
import type { WorkOrder } from '@/shared/work-orders/work-order-queries'
import { WorkOrderSheet } from './work-order-sheet'

const texts = messages.workOrder

export function PrintWorkOrderPage() {
  return (
    <RoleOnly title={texts.print} roles={workOrderReaders}>
      <OpenedWorkOrder>{(order) => <PrintWorkOrder order={order} />}</OpenedWorkOrder>
    </RoleOnly>
  )
}

function PrintWorkOrder({ order }: { order: WorkOrder }) {
  const photo = useProductPhoto(order.photo_path, 'large')
  if (order.photo_path && !photo.data && !photo.isError) return <LoadingPage />
  return (
    <PrintPage
      title={texts.print}
      hint={texts.printHint}
      printLabel={texts.printNow}
      paper={workOrderPaper}
      back={<WorkOrderLink order={order} />}
    >
      <PaperSheet paper={workOrderPaper} label={order.code}>
        <WorkOrderSheet order={order} photo={photo.data ?? null} />
      </PaperSheet>
    </PrintPage>
  )
}
