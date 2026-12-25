import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { CashAccountForm } from './cash-account-form'

export function NewCashAccountPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.cashAccount.add}
      formName="cash_account"
      page={{ to: '/settings/cash-accounts/new' }}
      listPage={{ to: '/settings/cash-accounts' }}
      listTitle={messages.cashAccount.title}
    >
      {(draftId) => (
        <CashAccountForm
          cashAccountId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/settings/cash-accounts', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
