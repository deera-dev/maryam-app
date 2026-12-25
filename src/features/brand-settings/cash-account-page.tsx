import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { CashAccountForm } from './cash-account-form'
import { archiveCashAccount, getCashAccount } from './cash-account-requests'
import { settingsHistoryTables } from './settings-history'

const texts = messages.cashAccount

export function CashAccountPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { cashAccountId = '' } = useParams({ strict: false })

  return (
    <RecordPage
      key={cashAccountId}
      table="cash_accounts"
      recordId={cashAccountId}
      title={texts.title}
      listPage={{ to: '/settings/cash-accounts' }}
      historyTables={settingsHistoryTables}
      duplicateText={texts.duplicate}
      load={() => getCashAccount(client, cashAccountId)}
      archive={(archived) => archiveCashAccount(client, cashAccountId, archived)}
    >
      <CashAccountForm
        cashAccountId={cashAccountId}
        onSaved={() => refreshRecords(queryClient)}
      />
    </RecordPage>
  )
}
