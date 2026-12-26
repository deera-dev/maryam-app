import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { EntryContent } from './entry-content'
import { getCashEntry } from './entry-requests'
import { financeHistoryTables } from './finance-history'

export function EntryPage() {
  return (
    <RoleOnly title={messages.cash.title} roles="money">
      <OpenedEntry />
    </RoleOnly>
  )
}

function OpenedEntry() {
  const client = useClient()
  const { entryId = '' } = useParams({ strict: false })
  const entry = useQuery({
    queryKey: ['cash', 'entry', entryId],
    queryFn: () => getCashEntry(client, entryId),
  })
  const back =
    entry.data?.kind === 'transfer' ? (
      <BackLink to="/finance/transfers">{messages.cashTransfer.title}</BackLink>
    ) : (
      <BackLink to="/finance">{messages.cash.title}</BackLink>
    )

  if (entry.data === undefined) {
    return entry.isError ? (
      <RetryPage error={entry.error} onRetry={() => entry.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (entry.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={entry.data.document_number} isRecord back={back}>
        {entry.data.voided_at ? <StatusBadge status="voided" /> : null}
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <EntryContent entry={entry.data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="cash_entries"
                recordId={entryId}
                tables={financeHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
