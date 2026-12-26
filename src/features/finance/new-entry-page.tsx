import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { EntryFields } from './entry-fields'
import { recordEntry } from './entry-requests'
import { type EntryInput, type EntryOutput, entryRules } from './entry-rules'
import { useLikelyAccount } from './use-likely-account'

const texts = messages.cashEntry

const labels = {
  kind: texts.kind,
  amount: messages.cash.amount,
  cash_category_id: messages.cash.category,
  cash_account_id: messages.cash.account,
  occurred_on: messages.cash.day,
  note: messages.purchase.noteShort,
}

export function NewEntryPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="cash_entry"
      page={{ to: '/finance/entries/new' }}
      listPage={{ to: '/finance' }}
      listTitle={messages.cash.title}
      roles="money"
    >
      {(draftId) => <EntryForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function EntryForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { findAccount, keepAccount } = useLikelyAccount('cash-entry')

  return (
    <DraftForm<EntryInput, EntryOutput>
      target={{ brandId: brand.id, formName: 'cash_entry', recordId: null }}
      draftId={draftId}
      rules={entryRules}
      labels={labels}
      load={async () => ({
        kind: 'money_out',
        amount: '',
        cash_category_id: '',
        cash_account_id: await findAccount(),
        occurred_on: today(),
        note: '',
      })}
      save={async (values, draft) => {
        await recordEntry(client, brand.id, values, draft)
        keepAccount(values.cash_account_id)
      }}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/finance', replace: true })
      }}
    >
      {(form) => <EntryFields form={form} />}
    </DraftForm>
  )
}
