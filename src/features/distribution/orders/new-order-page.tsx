import { useNavigate, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { getCustomer } from '@/shared/customers/customer-requests'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { OrderFields } from './order-fields'
import { OrderForm } from './order-form'
import { orderKeepers } from './order-roles'
import { fillBuyer } from './order-rules'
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
  const client = useClient()
  const { reseller, customer }: { reseller?: string; customer?: string } = useSearch({
    strict: false,
  })

  return (
    <OrderForm
      orderId={null}
      draftId={draftId}
      load={async () => {
        const [order, buyer] = await Promise.all([
          startOrder(),
          customer ? getCustomer(client, customer) : null,
        ])
        if (reseller) return { ...order, kind: 'regional', reseller_id: reseller }
        return buyer ? { ...order, kind: 'online', ...fillBuyer(buyer) } : order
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
