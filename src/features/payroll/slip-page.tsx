import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDay } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'
import { PayStatusBadge } from './pay-status'
import { getSlip } from './payroll-requests'
import { payrollReaders } from './payroll-roles'
import { SlipContent, statusOf } from './slip-content'
import { slipHistoryTables } from './slip-history'

const texts = messages.payroll

export function SlipPage() {
  return (
    <RoleOnly title={texts.title} roles={payrollReaders}>
      <OpenSlip />
    </RoleOnly>
  )
}

function OpenSlip() {
  const client = useClient()
  const { slipId = '' } = useParams({ strict: false })
  const slip = useQuery({
    queryKey: ['payroll', 'slip', slipId],
    queryFn: () => getSlip(client, slipId),
  })

  if (slip.data === undefined) {
    return slip.isError ? (
      <RetryPage error={slip.error} onRetry={() => slip.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (slip.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/payroll">{texts.title}</BackLink>}
      />
    )
  }
  const { worker_code, worker_name, pays_on, document_number } = slip.data
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader
        title={`${worker_code} · ${worker_name}`}
        isRecord
        back={
          <BackLink to="/payroll/$payday" params={{ payday: pays_on }}>
            {formatDay(pays_on)}
          </BackLink>
        }
      >
        <p className="font-semibold">{document_number}</p>
        <PayStatusBadge status={statusOf(slip.data)} />
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <SlipContent slip={slip.data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="wage_payments"
                recordId={slipId}
                tables={slipHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
