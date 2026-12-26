import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { OldDebtContent } from './old-debt-content'
import { getOldDebt } from './old-debt-requests'

const texts = messages.openingDebt
const showDay = (value: unknown) => formatDay(String(value))

const historyTables: HistoryTables = {
  payables: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      supplier_id: { label: texts.supplier },
      document_number: { label: texts.number },
      incurred_on: { label: texts.date, show: showDay },
      due_date: { label: texts.dueDate, show: showDay },
      amount: {
        label: texts.amount,
        show: (value) => formatRupiah(Number(value)),
      },
    },
  },
}

export function OldDebtPage() {
  return (
    <RoleOnly title={messages.debt.title} roles="money">
      <OpenedDebt />
    </RoleOnly>
  )
}

function OpenedDebt() {
  const client = useClient()
  const { debtId = '' } = useParams({ strict: false })
  const debt = useQuery({
    queryKey: ['suppliers', 'old-debt', debtId],
    queryFn: () => getOldDebt(client, debtId),
  })
  const back = <BackLink to="/finance/debts">{messages.debt.title}</BackLink>

  if (debt.data === undefined) {
    return debt.isError ? (
      <RetryPage error={debt.error} onRetry={() => debt.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (debt.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={debt.data.document_number} isRecord back={back}>
        {debt.data.voided_at ? <StatusBadge status="voided" /> : null}
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <OldDebtContent debt={debt.data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory table="payables" recordId={debtId} tables={historyTables} />
            ),
          },
        ]}
      />
    </section>
  )
}
