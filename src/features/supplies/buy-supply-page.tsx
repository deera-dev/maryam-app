import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { emptyPurchase, purchaseLabels } from '@/shared/purchases/purchase-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { RetryMessage } from '@/shared/retry-message'
import { BoughtTotal, BuyFields } from './buy-fields'
import { buySupplies, listKnownSupplies } from './buy-requests'
import { buyRules } from './buy-rules'
import { buildSupplyDirectory, type SupplyDirectory } from './supply-directory'

const texts = messages.buySupply

const labels = {
  ...purchaseLabels,
  rows: texts.table,
  new_supplies: texts.supply,
}

const duplicates = [
  {
    field: 'new_supplies' as const,
    message: messages.supply.duplicate,
    constraint: 'supplies_name_key',
  },
  { field: 'rows' as const, message: messages.purchase.alreadySaved },
]

export function BuySupplyPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="supply_purchase"
      page={{ to: '/supplies/buy' }}
      listPage={{ to: '/supplies/purchases' }}
      listTitle={messages.supplyPurchase.title}
    >
      {(draftId) => <OpenPurchase draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenPurchaseProps = { draftId: string | undefined }

function OpenPurchase({ draftId }: OpenPurchaseProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const known = useQuery({
    queryKey: ['supplies', 'known', brand.id],
    queryFn: () => listKnownSupplies(client, brand.id),
  })
  const supplies = useMemo(
    () => known.data && buildSupplyDirectory(known.data),
    [known.data],
  )
  if (supplies) return <PurchaseForm draftId={draftId} supplies={supplies} />
  return known.isError ? (
    <RetryMessage error={known.error} onRetry={() => known.refetch()} />
  ) : (
    <Loading />
  )
}

type PurchaseFormProps = OpenPurchaseProps & { supplies: SupplyDirectory }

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
