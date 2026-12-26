import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { handlesSalaryOf, useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { PartsForm } from './parts-form'
import { SalaryOnly } from './salary-only'
import { getStaffSalary } from './salary-requests'
import { useSalaryMonth } from './use-salary-month'

const texts = messages.salary

export function PartsPage() {
  return (
    <SalaryOnly title={texts.parts}>
      <OpenParts />
    </SalaryOnly>
  )
}

function OpenParts() {
  const client = useClient()
  const viewer = useCurrentStaff()
  const { brand } = viewer
  const { staffId = '' } = useParams({ strict: false })
  const current = useSalaryMonth()
  const person = useQuery({
    queryKey: ['salaries', 'person', brand.id, staffId],
    queryFn: () => getStaffSalary(client, brand.id, staffId),
  })

  const failed = [person, current].find(
    (query) => query.isError && query.data === undefined,
  )
  if (failed) return <RetryPage error={failed.error} onRetry={() => failed.refetch()} />
  if (person.data === undefined || !current.data) return <LoadingPage />
  if (person.data === null) {
    return (
      <ScreenMessage
        title={messages.staff.notFound}
        back={<BackLink to="/salaries">{texts.title}</BackLink>}
      />
    )
  }
  return (
    <ScreenMessage
      title={texts.parts}
      back={
        <BackLink to="/salaries/staff/$staffId" params={{ staffId }}>
          {person.data.staff_name}
        </BackLink>
      }
    >
      {handlesSalaryOf(viewer, staffId) ? (
        <PartsForm staffId={staffId} month={current.data.month} />
      ) : (
        <p>{texts.own}</p>
      )}
    </ScreenMessage>
  )
}
