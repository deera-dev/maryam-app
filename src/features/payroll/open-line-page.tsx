import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { LockWages } from './lock-wages'
import { MoveCards } from './move-cards'
import { PayBreakdown } from './pay-breakdown'
import { PayItems } from './pay-items'
import { readPayday } from './payday'
import { listPayroll, type PayLine } from './payroll-requests'
import { payrollReaders, payrollStaff } from './payroll-roles'
import { PlanRepayment } from './plan-repayment'

const texts = messages.payroll

export function OpenLinePage() {
  return (
    <RoleOnly title={texts.title} roles={payrollReaders}>
      <OpenLine />
    </RoleOnly>
  )
}

function OpenLine() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const params = useParams({ strict: false })
  const { workerId = '' } = params
  const payday = readPayday(params.payday)
  const lines = useQuery({
    queryKey: ['payroll', 'line', brand.id, payday, workerId],
    queryFn: () => listPayroll(client, brand.id, payday, { workerId }),
  })
  const back = (
    <BackLink to="/payroll/$payday" params={{ payday }}>
      {formatDay(payday)}
    </BackLink>
  )

  if (lines.data === undefined) {
    return lines.isError ? (
      <RetryPage error={lines.error} onRetry={() => lines.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  const line = lines.data.find(({ status }) => status === 'open')
  const slipId = lines.data.find(
    ({ wage_payment_id }) => wage_payment_id,
  )?.wage_payment_id
  if (!line && slipId) {
    return <Navigate to="/payroll/slips/$slipId" params={{ slipId }} replace />
  }
  if (!line) return <ScreenMessage title={texts.nothingOpen} back={back} />
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader
        title={`${line.worker_code} · ${line.worker_name}`}
        isRecord
        back={back}
      />
      <div className="flex max-w-xl flex-col gap-6">
        <PayBreakdown amounts={line} />
        {holdsRole(brand, payrollStaff) ? (
          <LineActions line={line} payday={payday} />
        ) : null}
        <PayItems workerId={workerId} payday={payday} />
      </div>
    </section>
  )
}

function LineActions({ line, payday }: { line: PayLine; payday: string }) {
  const owed = line.balance_after + line.repayment
  return (
    <>
      {owed > 0 ? (
        <PlanRepayment key={line.repayment} line={line} payday={payday} />
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline" size="sm">
          <Link
            to="/pay-adjustments/new"
            search={{ worker: line.worker_id }}
            state={{ comesBack: true }}
          >
            {messages.payAdjustment.add}
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link
            to="/cash-advances/new"
            search={{ worker: line.worker_id }}
            state={{ comesBack: true }}
          >
            {messages.cashAdvance.add}
          </Link>
        </Button>
        <MoveCards workerId={line.worker_id} payday={payday} />
      </div>
      <div className="flex flex-col gap-2">
        <LockWages payday={payday} lines={[line]} isAlone />
        <p className="text-muted-foreground">{texts.lockOneHint}</p>
      </div>
    </>
  )
}
