import { useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { emptyOpening, openingLabels } from '@/shared/purchases/opening-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { recordOpeningSupplies } from './buy-requests'
import { supplyDuplicates } from './new-supplies'
import { OpenedTotal, SupplyOpeningFields } from './opening-fields'
import { supplyOpeningRules } from './opening-rules'
import type { SupplyDirectory } from './supply-directory'
import { WithSupplies } from './with-supplies'

const texts = messages.openingMaterial
const labels = {
  ...openingLabels,
  rows: texts.supplyTable,
  new_supplies: messages.buySupply.supply,
}
const duplicates = supplyDuplicates(texts.alreadySaved)

export function NewSupplyOpeningPage() {
  return (
    <NewRecordPage
      title={texts.addSupply}
      formName="supply_opening"
      page={{ to: '/supplies/openings/new' }}
      listPage={{ to: '/supplies/openings' }}
      listTitle={texts.supplyTitle}
    >
      {(draftId) => (
        <WithSupplies>
          {(supplies) => <OpeningForm draftId={draftId} supplies={supplies} />}
        </WithSupplies>
      )}
    </NewRecordPage>
  )
}

type OpeningFormProps = { draftId: string | undefined; supplies: SupplyDirectory }

function OpeningForm({ draftId, supplies }: OpeningFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [purchaseId] = useState(() => crypto.randomUUID())
  const rules = useMemo(() => supplyOpeningRules(supplies), [supplies])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'supply_opening', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={labels}
      duplicate={duplicates}
      isWide
      load={async () => ({ ...emptyOpening(), rows: '', new_supplies: '' })}
      save={(values, draft) =>
        recordOpeningSupplies(
          client,
          { brand_id: brand.id, purchase_id: purchaseId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/purchases/$purchaseId', params: { purchaseId }, replace: true })
      }
      total={(form) => <OpenedTotal form={form} supplies={supplies} />}
    >
      {(form) => <SupplyOpeningFields form={form} supplies={supplies} />}
    </DraftForm>
  )
}
