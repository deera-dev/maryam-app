import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { recordTransfer } from './entry-requests'
import { type TransferInput, type TransferOutput, transferRules } from './entry-rules'
import { TransferFields } from './transfer-fields'
import { useLikelyAccount } from './use-likely-account'

const texts = messages.cashTransfer

const labels = {
  from_account_id: texts.from,
  to_account_id: texts.to,
  amount: messages.cash.amount,
  fee: texts.feeShort,
  occurred_on: messages.cash.day,
  note: messages.purchase.noteShort,
}

export function NewTransferPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="cash_transfer"
      page={{ to: '/finance/transfers/new' }}
      listPage={{ to: '/finance/transfers' }}
      listTitle={texts.title}
      roles="money"
    >
      {(draftId) => <TransferForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function TransferForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const origin = useLikelyAccount('transfer-from')
  const destination = useLikelyAccount('transfer-to')

  return (
    <DraftForm<TransferInput, TransferOutput>
      target={{ brandId: brand.id, formName: 'cash_transfer', recordId: null }}
      draftId={draftId}
      rules={transferRules}
      labels={labels}
      load={async () => ({
        from_account_id: await origin.findAccount(),
        to_account_id: await destination.findAccount(),
        amount: '',
        fee: '',
        occurred_on: today(),
        note: '',
      })}
      save={async (values, draft) => {
        await recordTransfer(client, brand.id, values, draft)
        origin.keepAccount(values.from_account_id)
        destination.keepAccount(values.to_account_id)
      }}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/finance/transfers', replace: true })
      }}
    >
      {(form) => <TransferFields form={form} />}
    </DraftForm>
  )
}
