import { useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { emptyPurchase, purchaseLabels } from '@/shared/purchases/purchase-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { BoughtTotal, BuyFields } from './buy-fields'
import { buySupplies } from './buy-requests'
import { buyRules } from './buy-rules'
import { supplyDuplicates } from './new-supplies'
import type { SupplyDirectory } from './supply-directory'
import { WithSupplies } from './with-supplies'

const texts = messages.buySupply

const labels = {
  ...purchaseLabels,
  rows: texts.table,
  new_supplies: texts.supply,
}

const duplicates = supplyDuplicates(messages.purchase.alreadySaved)

export function BuySupplyPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="supply_purchase"
      page={{ to: '/supplies/buy' }}
      listPage={{ to: '/supplies/purchases' }}
      listTitle={messages.supplyPurchase.title}
    >
      {(draftId) => (
        <WithSupplies>
          {(supplies) => <PurchaseForm draftId={draftId} supplies={supplies} />}
        </WithSupplies>
      )}
    </NewRecordPage>
  )
}

type PurchaseFormProps = { draftId: string | undefined; supplies: SupplyDirectory }

function PurchaseForm({ draftId, supplies }: PurchaseFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [purchaseId] = useState(() => crypto.randomUUID())
  const rules = useMemo(() => buyRules(supplies), [supplies])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'supply_purchase', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={labels}
      duplicate={duplicates}
      isWide
      load={async () => ({ ...emptyPurchase(), rows: '', new_supplies: '' })}
      save={(values, draft) =>
        buySupplies(
          client,
          { brand_id: brand.id, purchase_id: purchaseId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/purchases/$purchaseId', params: { purchaseId }, replace: true })
      }
      total={(form) => <BoughtTotal form={form} supplies={supplies} />}
    >
      {(form) => <BuyFields form={form} supplies={supplies} />}
    </DraftForm>
  )
}
