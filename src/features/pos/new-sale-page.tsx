import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { RetryMessage } from '@/shared/retry-message'
import { SaleFields } from './sale-fields'
import { recordSale } from './sale-requests'
import { saleStaff } from './sale-roles'
import { saleRules } from './sale-rules'
import { SellingBar } from './selling-bar'
import { useSellingStores } from './use-stores'

const texts = messages.sale

const labels = {
  location_id: texts.store,
  lines: messages.selling.picked,
  customer_name: texts.customer,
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
      {(draftId) => <NewSale draftId={draftId} />}
    </NewRecordPage>
  )
}

function NewSale({ draftId }: { draftId: string | undefined }) {
  const stores = useSellingStores()
  if (!stores.isLoaded) {
    return stores.error ? (
      <RetryMessage error={stores.error} onRetry={() => stores.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (stores.choices.length === 0) return <p>{messages.location.noneKept}</p>
  return <SaleForm draftId={draftId} stores={stores} />
}

type SaleFormProps = {
  draftId: string | undefined
  stores: ReturnType<typeof useSellingStores>
}

function SaleForm({ draftId, stores }: SaleFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [saleId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'sale', recordId: null }}
      draftId={draftId}
      rules={saleRules}
      labels={labels}
      isWide
      load={async () => ({
        location_id: stores.likelyStore,
        lines: '[]',
        customer_name: '',
        discount_kind: 'amount',
        discount: '',
        payment_method: 'cash',
        cash_received: '',
      })}
      save={async (values, draft) => {
        await recordSale(
          client,
          { sale_id: saleId, brand_id: brand.id, ...values },
          draft,
        )
        stores.keepStore(values.location_id)
      }}
      onSaved={() =>
        navigate({ to: '/sales/$saleId', params: { saleId }, replace: true })
      }
      bar={(form, pending) => <SellingBar form={form} pending={pending} />}
    >
      {(form) => <SaleFields form={form} stores={stores.choices} />}
    </DraftForm>
  )
}
