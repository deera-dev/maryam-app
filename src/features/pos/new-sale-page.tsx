import { useNavigate, useRouter } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { goBack } from '@/shared/drafts/use-after-save'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { pickedToast } from '@/shared/selling/sellable-catalog'
import { ConnectReceiptPrinter } from './connect-receipt-printer'
import { SaleFields } from './sale-fields'
import { saleStaff } from './sale-roles'
import { addUpPaid, type PaidSale, saleRules } from './sale-rules'
import { SellingBar } from './selling-bar'
import { SellingStores, type Stores } from './selling-stores'
import { useCart } from './use-cart'
import { usePrintAfterSale } from './use-print-after-sale'
import { useRecordSale } from './use-record-sale'

const texts = messages.sale

const labels = {
  location_id: texts.store,
  lines: messages.selling.picked,
  customer_id: messages.customer.one,
  customer_name: texts.customer,
  customer_phone: messages.customer.phone,
  discount_kind: texts.discountKind,
  discount: texts.discount,
  payment_method: texts.payment,
  cash_received: texts.received,
}

export function NewSalePage() {
  return (
    <NewRecordPage
      title={texts.sell}
      formName="sale"
      page={{ to: '/sales/new' }}
      listPage={{ to: '/sales' }}
      listTitle={texts.title}
      roles={saleStaff}
    >
      {(draftId) => (
        <>
          <ConnectReceiptPrinter />
          <SellingStores>
            {(stores) => <SaleForm draftId={draftId} stores={stores} />}
          </SellingStores>
        </>
      )}
    </NewRecordPage>
  )
}

type SaleFormProps = {
  draftId: string | undefined
  stores: Stores
}

function SaleForm({ draftId, stores }: SaleFormProps) {
  const navigate = useNavigate()
  const router = useRouter()
  const cart = useCart()
  const printAfterSale = usePrintAfterSale()
  const recordSale = useRecordSale()
  const { brand } = useCurrentStaff()
  const saleId = useRef('')
  const [lastSale, setLastSale] = useState<PaidSale>()

  async function startNext() {
    toast.dismiss(pickedToast)
    void printAfterSale(saleId.current)
    if (cart.isOpen) await goBack(router)
    if (draftId) await navigate({ to: '/sales/new', replace: true })
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'sale', recordId: null }}
      draftId={draftId}
      rules={saleRules}
      labels={labels}
      isWide
      load={async () => {
        saleId.current = crypto.randomUUID()
        return {
          location_id: lastSale?.storeId ?? stores.likelyStore,
          lines: '[]',
          customer_id: '',
          customer_name: '',
          customer_phone: '',
          discount_kind: 'amount',
          discount: '',
          payment_method: 'cash',
          cash_received: '',
        }
      }}
      save={async (values, draft) => {
        await recordSale(
          { sale_id: saleId.current, brand_id: brand.id, ...values },
          draft,
        )
        stores.keepStore(values.location_id)
        setLastSale({ id: saleId.current, ...addUpPaid(values) })
      }}
      onSaved={startNext}
      bar={(form, pending) => <SellingBar form={form} pending={pending} />}
    >
      {(form) => <SaleFields form={form} stores={stores.choices} lastSale={lastSale} />}
    </DraftForm>
  )
}
