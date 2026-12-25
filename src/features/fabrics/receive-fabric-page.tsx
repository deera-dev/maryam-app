import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { messages } from '@/shared/messages'
import { emptyPurchase, purchaseLabels } from '@/shared/purchases/purchase-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { PurchaseTotal } from './purchase-total'
import { ReceiveFields } from './receive-fields'
import { recordFabricPurchase } from './receive-requests'
import { receiveRules } from './receive-rules'

const texts = messages.receiveFabric

const labels = {
  ...purchaseLabels,
  fabric_id: texts.fabric,
  unit: texts.unit,
  colorways: texts.quantities,
  unit_price: texts.prices.yard,
}

export function ReceiveFabricPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="fabric_purchase"
      page={{ to: '/fabrics/receive' }}
      listPage={{ to: '/fabrics/lots' }}
      listTitle={messages.fabricLot.title}
      roles={fabricEditors}
    >
      {(draftId) => <ReceiveForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function ReceiveForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [purchaseId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'fabric_purchase', recordId: null }}
      draftId={draftId}
      rules={receiveRules}
      labels={labels}
      duplicate={{ field: 'fabric_id', message: messages.purchase.alreadySaved }}
      load={async () => ({
        ...emptyPurchase(),
        fabric_id: '',
        unit: 'yard',
        colorways: '{}',
        unit_price: '',
      })}
      save={(values, draft) =>
        recordFabricPurchase(
          client,
          { brand_id: brand.id, purchase_id: purchaseId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/purchases/$purchaseId', params: { purchaseId }, replace: true })
      }
      total={(form) => <PurchaseTotal form={form} />}
    >
      {(form) => <ReceiveFields form={form} />}
    </DraftForm>
  )
}
