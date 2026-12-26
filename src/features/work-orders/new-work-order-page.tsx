import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { useOnlyChoice } from '@/shared/records/use-choices'
import { WorkOrderFields } from './work-order-fields'
import { WorkOrderForm } from './work-order-form'
import { startOrder } from './work-order-start'

const texts = messages.workOrder

export function NewWorkOrderPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="work_order"
      page={{ to: '/cutting/orders/new' }}
      listPage={{ to: '/cutting/orders' }}
      listTitle={texts.title}
      roles={cuttingRecorders}
    >
      {(draftId) => <NewWorkOrder draftId={draftId} />}
    </NewRecordPage>
  )
}

function NewWorkOrder({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const findOnlyChoice = useOnlyChoice()
  const { like }: { like?: string } = useSearch({ strict: false })

  return (
    <WorkOrderForm
      key={like}
      draftId={draftId}
      load={async () =>
        startOrder(client, brand.id, {
          likeId: like,
          cutterId: await findOnlyChoice('cutters'),
        })
      }
      onSaved={async (orderId) => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/print/work-orders/$orderId',
          params: { orderId },
          replace: true,
        })
      }}
    >
      {(form, orderId) => <WorkOrderFields form={form} orderId={orderId} />}
    </WorkOrderForm>
  )
}
