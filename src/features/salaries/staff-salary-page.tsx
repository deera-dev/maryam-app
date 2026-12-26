import { useQuery } from '@tanstack/react-query'
import { useParams, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { AdvanceBook } from './advance-book'
import { salaryHistoryTables } from './salary-history'
import { monthInPath, readMonth } from './salary-month'
import { SalaryOnly } from './salary-only'
import { SalaryOverview } from './salary-overview'
import { getStaffSalary } from './salary-requests'
import { StaffSlips } from './staff-slips'
import { useSalaryMonth } from './use-salary-month'

const texts = messages.salary

export function StaffSalaryPage() {
  return (
    <SalaryOnly title={texts.title}>
      <OpenStaffSalary />
    </SalaryOnly>
  )
}

function OpenStaffSalary() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { staffId = '' } = useParams({ strict: false })
  const search: { month?: string; tab?: string } = useSearch({ strict: false })
  const current = useSalaryMonth()
  const month = readMonth(search.month) ?? current.data?.month
  const person = useQuery({
    queryKey: ['salaries', 'person', brand.id, staffId],
    queryFn: () => getStaffSalary(client, brand.id, staffId),
  })

  const failed = [person, current].find(
    (query) => query.isError && query.data === undefined,
  )
  if (failed) return <RetryPage error={failed.error} onRetry={() => failed.refetch()} />
  if (person.data === undefined || !month) return <LoadingPage />

  const back = (
    <BackLink to="/salaries/$month" params={{ month: monthInPath(month) }}>
      {texts.title}
    </BackLink>
  )
  if (person.data === null) {
    return <ScreenMessage title={messages.staff.notFound} back={back} />
  }
  const { staff_name, is_closed, staff_salary_id } = person.data
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={staff_name} isRecord back={back}>
        {is_closed ? <StatusBadge status="voided" label={texts.accountClosed} /> : null}
      </ScreenHeader>
      <Tabs
        first={search.tab}
        tabs={[
          {
            id: 'salary',
            label: texts.salary,
            content: (
              <SalaryOverview staffId={staffId} month={month} person={person.data} />
            ),
          },
          {
            id: 'advances',
            label: messages.cashAdvance.title,
            content: <AdvanceBook staffId={staffId} balance={person.data.balance} />,
          },
          { id: 'slips', label: texts.slips, content: <StaffSlips staffId={staffId} /> },
          {
            id: 'history',
            label: messages.history.title,
            content: staff_salary_id ? (
              <RecordHistory
                table="staff_salaries"
                recordId={staff_salary_id}
                tables={salaryHistoryTables}
              />
            ) : (
              <p className="py-4">{messages.history.nothing}</p>
            ),
          },
        ]}
      />
    </section>
  )
}
