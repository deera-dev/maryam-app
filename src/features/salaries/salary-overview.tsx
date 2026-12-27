import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { handlesSalaryOf, useCurrentStaff } from '@/shared/current-staff'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { PaySalaries } from './pay-salaries'
import { SalaryBreakdown } from './salary-breakdown'
import { formatMonth, monthInPath, thisMonth } from './salary-month'
import { listSalaries, listSalaryItems, type StaffSalary } from './salary-requests'
import { SalaryStatusBadge } from './salary-status'

const texts = messages.salary

type SalaryOverviewProps = { staffId: string; month: string; person: StaffSalary }

export function SalaryOverview({ staffId, month, person }: SalaryOverviewProps) {
  const client = useClient()
  const current = useCurrentStaff()
  const { brand } = current
  const isHandled = handlesSalaryOf(current, staffId)
  const salary = useQuery({
    queryKey: ['salaries', 'one', brand.id, staffId, month],
    queryFn: async () => {
      const [[line], items] = await Promise.all([
        listSalaries(client, brand.id, month, { only_staff_id: staffId }),
        listSalaryItems(client, brand.id, staffId, month),
      ])
      return { line: line ?? null, items }
    },
  })

  if (!salary.data) {
    return salary.isError ? (
      <RetryMessage error={salary.error} onRetry={() => salary.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  const { line, items } = salary.data
  const status = line?.status ?? 'unset'
  const parts = (
    <Button asChild variant={status === 'unset' ? 'default' : 'outline'}>
      <Link to="/salaries/staff/$staffId/parts" params={{ staffId }}>
        {status === 'unset' ? texts.setUp : texts.change}
      </Link>
    </Button>
  )

  return (
    <div className="flex max-w-xl flex-col items-start gap-5">
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <h2 className="title text-2xl">{formatMonth(month)}</h2>
        <SalaryStatusBadge status={status} />
      </div>
      {line && status === 'unpaid' ? (
        <>
          <SalaryBreakdown lines={items} line={line} />
          {isHandled && month <= thisMonth() ? (
            <PaySalaries lines={[line]} month={month} />
          ) : null}
        </>
      ) : null}
      {line?.salary_payment_id ? (
        <>
          <SalaryBreakdown lines={[]} line={{ repayment: 0, amount: line.amount }} />
          <Button asChild>
            <Link
              to="/salaries/slips/$slipId"
              params={{ slipId: line.salary_payment_id }}
            >
              {texts.openSlip}
            </Link>
          </Button>
        </>
      ) : null}
      {status === 'unset' ? <p>{texts.unsetBody}</p> : null}
      {person.next_change ? (
        <p>{texts.nextChange.replace('{month}', formatMonth(person.next_change))}</p>
      ) : null}
      {isHandled ? null : <p>{texts.own}</p>}
      <div className="flex flex-wrap gap-3">
        {isHandled ? (
          <>
            {parts}
            <Button asChild variant="outline">
              <Link
                to="/salary-adjustments/new"
                search={{ staff: staffId }}
                state={{ comesBack: true }}
              >
                {messages.salaryAdjustment.add}
              </Link>
            </Button>
          </>
        ) : null}
        {status === 'paid' ? (
          <Button asChild variant="outline">
            <Link
              to="/print/salaries/$month"
              params={{ month: monthInPath(month) }}
              search={{ slip: line?.salary_payment_id ?? '' }}
            >
              {texts.printSlip}
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  )
}
