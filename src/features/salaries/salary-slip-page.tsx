import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { handlesSalaryOf, useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { BackLink } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { getSlip, type SalarySlip, voidSlip } from './pay-requests'
import { SalaryBreakdown } from './salary-breakdown'
import { salaryHistoryTables } from './salary-history'
import { formatMonth, monthInPath } from './salary-month'
import { SalaryOnly } from './salary-only'

const texts = messages.salary

export function SalarySlipPage() {
  return (
    <SalaryOnly title={texts.slip}>
      <OpenSlip />
    </SalaryOnly>
  )
}

function OpenSlip() {
  const client = useClient()
  const { slipId = '' } = useParams({ strict: false })
  const slip = useQuery({
    queryKey: ['salaries', 'slip', slipId],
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
        back={<BackLink to="/salaries">{texts.title}</BackLink>}
      />
    )
  }
  const { staff_id, staff_name, month, document_number, voided_at } = slip.data
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader
        title={texts.slipOf.replace('{month}', formatMonth(month))}
        isRecord
        back={
          <BackLink to="/salaries/staff/$staffId" params={{ staffId: staff_id }}>
            {staff_name}
          </BackLink>
        }
      >
        <p className="font-semibold">{document_number}</p>
        <StatusBadge
          status={voided_at ? 'voided' : 'done'}
          label={voided_at ? messages.status.voided : texts.statuses.paid}
        />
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
                table="salary_payments"
                recordId={slipId}
                tables={salaryHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}

function SlipContent({ slip }: { slip: SalarySlip }) {
  const client = useClient()
  const isHandled = handlesSalaryOf(useCurrentStaff(), slip.staff_id)
  return (
    <div className="flex max-w-xl flex-col items-start gap-6">
      <SalaryBreakdown lines={slip.lines} line={slip} balanceAfter={slip.balance_after} />
      <p>
        {slip.cash_account_name
          ? texts.paidFrom
              .replace('{date}', formatDay(slip.paid_on))
              .replace('{account}', slip.cash_account_name)
          : texts.paidByAdvance.replace('{date}', formatDay(slip.paid_on))}
      </p>
      {slip.voided_at ? null : (
        <Button asChild>
          <Link
            to="/print/salaries/$month"
            params={{ month: monthInPath(slip.month) }}
            search={{ slip: slip.id }}
          >
            {texts.printSlip}
          </Link>
        </Button>
      )}
      <RecordStamps record={slip} />
      {slip.voided_at || !isHandled ? null : (
        <VoidRecord
          name="void-salary"
          title={texts.voidSlip}
          body={texts.voidSlipBody}
          ownVoidUntil={null}
          change={(reason) => voidSlip(client, slip.id, reason)}
        />
      )}
    </div>
  )
}
