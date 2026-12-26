import { useNavigate, useSearch } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { OrderFields } from './order-fields'
import { OrderForm } from './order-form'
import { orderKeepers } from './order-roles'
import { useLikelyOrder } from './use-likely-order'

const texts = messages.order

export function NewOrderPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="sales_order"
      page={{ to: '/orders/new' }}
      listPage={{ to: '/orders' }}
      listTitle={texts.title}
      roles={orderKeepers}
    >
      {(draftId) => <NewOrder draftId={draftId} />}
    </NewRecordPage>
  )
}

function NewOrder({ draftId }: { draftId: string | undefined }) {
  const navigate = useNavigate()
  const { startOrder, keepOrder } = useLikelyOrder()
  const { reseller }: { reseller?: string } = useSearch({ strict: false })

  return (
    <OrderForm
      orderId={null}
      draftId={draftId}
      load={async () => {
        const order = await startOrder()
        return reseller ? { ...order, kind: 'regional', reseller_id: reseller } : order
      }}
      onKept={keepOrder}
      onSaved={(orderId) =>
        navigate({ to: '/orders/$orderId', params: { orderId }, replace: true })
      }
    >
      {(form) => <OrderFields form={form} />}
    </OrderForm>
  )
}
