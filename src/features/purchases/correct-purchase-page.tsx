import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { readCorrection } from './corrected-lines'
import { CorrectionFields } from './correction-fields'
import {
  type CorrectionInput,
  type CorrectionOutput,
  correctionLabels,
  correctionRules,
} from './correction-rules'
import { correctPurchase, getPurchase, type Purchase } from './purchase-requests'

const texts = messages.purchaseCorrection

export function CorrectPurchasePage() {
  const client = useClient()
  const { purchaseId = '' } = useParams({ strict: false })
  const purchase = useQuery({
    queryKey: ['purchases', 'detail', purchaseId],
    queryFn: () => getPurchase(client, purchaseId),
  })
  if (purchase.data === undefined) {
    return purchase.isError ? (
      <RetryPage error={purchase.error} onRetry={() => purchase.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  const back = (
    <BackLink to="/purchases/$purchaseId" params={{ purchaseId }}>
      {purchase.data?.document_number ?? messages.fabricLot.title}
    </BackLink>
  )
  if (!purchase.data?.can_correct) {
    return (
      <ScreenMessage
        title={texts.title}
        body={purchase.data ? messages.error.notAllowed : messages.settings.notFound}
        back={back}
      />
    )
  }
  return (
    <ScreenMessage title={texts.title} back={back}>
      <CorrectionForm purchase={purchase.data} />
    </ScreenMessage>
  )
}

function CorrectionForm({ purchase }: { purchase: Purchase }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const rules = useMemo(() => correctionRules(purchase), [purchase])

  return (
    <DraftForm<CorrectionInput, CorrectionOutput>
      target={{
        brandId: brand.id,
        formName: 'purchase_correction',
        recordId: purchase.id,
      }}
      rules={rules}
      labels={correctionLabels}
      load={async () => ({
        supplier_id: purchase.supplier_id ?? '',
        due_date: purchase.due_date ?? '',
        lines: '',
        note: purchase.note ?? '',
        reason: '',
      })}
      save={(values, draft) => correctPurchase(client, purchase.id, values, draft)}
      onSaved={() =>
        navigate({
          to: '/purchases/$purchaseId',
          params: { purchaseId: purchase.id },
          replace: true,
        })
      }
      total={(form) => {
        const { total } = readCorrection(purchase, form.watch('lines'))
        return (
          <>
            <span className="font-semibold">{messages.purchase.total}</span>
            <span className="title break-words text-2xl">{formatRupiah(total)}</span>
          </>
        )
      }}
    >
      {(form) => <CorrectionFields form={form} purchase={purchase} />}
    </DraftForm>
  )
}
