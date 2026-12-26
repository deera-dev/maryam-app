import { useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { messages } from '@/shared/messages'
import { emptyPurchase, purchaseLabels } from '@/shared/purchases/purchase-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import type { FabricDirectory } from './fabric-directory'
import { PurchaseTotal } from './purchase-total'
import { receiptDuplicates, receiptLabels } from './receipt-texts'
import { ReceiveFields } from './receive-fields'
import { receiveFabrics } from './receive-requests'
import { emptyReceipt, readTypedReceipt, receiveRules } from './receive-rules'
import { WithFabrics } from './with-fabrics'

const texts = messages.receiveFabric

const labels = { ...purchaseLabels, ...receiptLabels, rows: texts.table }
const duplicates = receiptDuplicates(messages.purchase.alreadySaved)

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
      {(draftId) => (
        <WithFabrics>
          {(fabrics) => <ReceiveForm draftId={draftId} fabrics={fabrics} />}
        </WithFabrics>
      )}
    </NewRecordPage>
  )
}

type ReceiveFormProps = { draftId: string | undefined; fabrics: FabricDirectory }

function ReceiveForm({ draftId, fabrics }: ReceiveFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [purchaseId] = useState(() => crypto.randomUUID())
  const rules = useMemo(() => receiveRules(fabrics), [fabrics])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'fabric_purchase', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={labels}
      duplicate={duplicates}
      isWide
      load={async () => ({
        ...emptyPurchase(),
        ...emptyReceipt(),
      })}
      save={(values, draft) =>
        receiveFabrics(
          client,
          { brand_id: brand.id, purchase_id: purchaseId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/purchases/$purchaseId', params: { purchaseId }, replace: true })
      }
      total={(form) => (
        <PurchaseTotal lines={readTypedReceipt(form.watch(), fabrics).lines} />
      )}
    >
      {(form) => <ReceiveFields form={form} fabrics={fabrics} />}
    </DraftForm>
  )
}
