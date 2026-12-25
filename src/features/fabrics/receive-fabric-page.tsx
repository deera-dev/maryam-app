import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { emptyPurchase, purchaseLabels } from '@/shared/purchases/purchase-rules'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { RetryMessage } from '@/shared/retry-message'
import {
  buildFabricDirectory,
  type FabricDirectory,
  listFabricsWithColors,
} from './fabric-directory'
import { PurchaseTotal } from './purchase-total'
import { ReceiveFields } from './receive-fields'
import { receiveFabrics } from './receive-requests'
import { receiveRules } from './receive-rules'

const texts = messages.receiveFabric

const labels = {
  ...purchaseLabels,
  unit: texts.unit,
  rows: texts.table,
  new_fabrics: texts.fabric,
  new_colors: messages.color.title,
}

const duplicates = [
  {
    field: 'new_fabrics' as const,
    message: messages.fabric.duplicateShortCode,
    constraint: 'fabrics_short_code_key',
  },
  {
    field: 'new_fabrics' as const,
    message: messages.fabric.duplicateVendorCode,
    constraint: 'fabrics_vendor_code_key',
  },
  {
    field: 'rows' as const,
    message: messages.fabric.duplicateColor,
    constraint: 'fabric_colorways_code_key',
  },
  { field: 'rows' as const, message: messages.purchase.alreadySaved },
]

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
      {(draftId) => <OpenReceipt draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenReceiptProps = { draftId: string | undefined }

function OpenReceipt({ draftId }: OpenReceiptProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const fabrics = useQuery({
    queryKey: ['fabrics', 'with-colors', brand.id],
    queryFn: () => listFabricsWithColors(client, brand.id),
  })
  const directory = useMemo(
    () => fabrics.data && buildFabricDirectory(fabrics.data),
    [fabrics.data],
  )
  if (directory) return <ReceiveForm draftId={draftId} fabrics={directory} />
  return fabrics.isError ? (
    <RetryMessage error={fabrics.error} onRetry={() => fabrics.refetch()} />
  ) : (
    <Loading />
  )
}

type ReceiveFormProps = OpenReceiptProps & { fabrics: FabricDirectory }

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
        unit: 'yard',
        rows: '',
        new_fabrics: '',
        new_colors: '',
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
      total={(form) => <PurchaseTotal form={form} fabrics={fabrics} />}
    >
      {(form) => <ReceiveFields form={form} fabrics={fabrics} />}
    </DraftForm>
  )
}
