import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { emptyPurchase, purchaseLabels } from '@/shared/purchases/purchase-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { BuyFields } from './buy-fields'
import { recordSupplyPurchase } from './buy-requests'
import { buyRules } from './buy-rules'

const texts = messages.buySupply

const labels = {
  ...purchaseLabels,
  supply_id: texts.supply,
  quantity: messages.purchase.quantity,
  total_price: texts.totalPrice,
}

export function BuySupplyPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="supply_purchase"
      page={{ to: '/supplies/buy' }}
      listPage={{ to: '/supplies/purchases' }}
      listTitle={messages.supplyPurchase.title}
    >
      {(draftId) => <BuyForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function BuyForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [purchaseId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'supply_purchase', recordId: null }}
      draftId={draftId}
      rules={buyRules}
      labels={labels}
      duplicate={{ field: 'supply_id', message: messages.purchase.alreadySaved }}
      load={async () => ({
        ...emptyPurchase(),
        supply_id: '',
        quantity: '',
        total_price: '',
      })}
      save={(values, draft) =>
        recordSupplyPurchase(
          client,
          { brand_id: brand.id, purchase_id: purchaseId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/purchases/$purchaseId', params: { purchaseId }, replace: true })
      }
    >
      {(form) => <BuyFields form={form} />}
    </DraftForm>
  )
}
