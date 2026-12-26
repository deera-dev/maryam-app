import { useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { messages } from '@/shared/messages'
import { emptyOpening, openingLabels } from '@/shared/purchases/opening-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import type { FabricDirectory } from './fabric-directory'
import { FabricOpeningFields } from './opening-fields'
import { fabricOpeningRules } from './opening-rules'
import { PurchaseTotal } from './purchase-total'
import { receiptDuplicates, receiptLabels } from './receipt-texts'
import { recordOpeningFabrics } from './receive-requests'
import { emptyReceipt, readTypedReceipt } from './receive-rules'
import { WithFabrics } from './with-fabrics'

const texts = messages.openingMaterial
const labels = { ...openingLabels, ...receiptLabels, rows: texts.fabricTable }
const duplicates = receiptDuplicates(texts.alreadySaved)

export function NewFabricOpeningPage() {
  return (
    <NewRecordPage
      title={texts.addFabric}
      formName="fabric_opening"
      page={{ to: '/fabrics/openings/new' }}
      listPage={{ to: '/fabrics/openings' }}
      listTitle={texts.fabricTitle}
      roles={fabricEditors}
    >
      {(draftId) => (
        <WithFabrics>
          {(fabrics) => <OpeningForm draftId={draftId} fabrics={fabrics} />}
        </WithFabrics>
      )}
    </NewRecordPage>
  )
}

type OpeningFormProps = { draftId: string | undefined; fabrics: FabricDirectory }

function OpeningForm({ draftId, fabrics }: OpeningFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [purchaseId] = useState(() => crypto.randomUUID())
  const rules = useMemo(() => fabricOpeningRules(fabrics), [fabrics])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'fabric_opening', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={labels}
      duplicate={duplicates}
      isWide
      load={async () => ({ ...emptyOpening(), ...emptyReceipt() })}
      save={(values, draft) =>
        recordOpeningFabrics(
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
        <PurchaseTotal lines={readTypedReceipt(form.watch(), fabrics, true).lines} />
      )}
    >
      {(form) => <FabricOpeningFields form={form} fabrics={fabrics} />}
    </DraftForm>
  )
}
