import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryPage } from '@/shared/retry-message'
import { MonthBar } from './month-bar'
import { readMonth } from './salary-month'
import { SalaryOnly } from './salary-only'
import { listSalaries, loadStores, type SalaryStatus } from './salary-requests'
import { SalaryRow } from './salary-row'
import { SalarySummary } from './salary-summary'
import { salaryTable } from './salary-table'
import { useSalaryMonth } from './use-salary-month'

const texts = messages.salary

export function SalariesPage() {
  return (
    <SalaryOnly title={texts.title}>
      <OpenMonth />
    </SalaryOnly>
  )
}

function OpenMonth() {
  const params: { month?: string } = useParams({ strict: false })
  const asked = readMonth(params.month)
  const current = useSalaryMonth()

  if (asked) return <Salaries month={asked} />
  if (current.data) return <Salaries month={current.data.month} />
  return current.isError ? (
    <RetryPage error={current.error} onRetry={() => current.refetch()} />
  ) : (
    <LoadingPage />
  )
}

function Salaries({ month }: { month: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const stores = useQuery({
    queryKey: ['stores', brand.id],
    queryFn: () => loadStores(client, brand.id),
  })
  const filters = [
    {
      id: 'statuses' as const,
      label: messages.settings.statusLabel,
      options: toOptions(texts.statuses),
    },
    { id: 'stores' as const, label: texts.store, options: stores.data ?? [] },
  ]

  return (
    <ListScreen
      key={brand.id}
      screen="salaries"
      icon="coins"
      title={texts.title}
      searchLabel={messages.staff.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['salaries', 'lines', brand.id, month]}
      loadPage={({ search, sort, chosen, after_id }) =>
        after_id
          ? Promise.resolve([])
          : listSalaries(client, brand.id, month, {
              search,
              sort,
              only_statuses: chosen.statuses as SalaryStatus[],
              only_location_ids: chosen.stores,
            })
      }
      empty={texts.empty}
      table={salaryTable(month)}
      top={
        <>
          <MonthBar month={month} />
          <SalarySummary key={month} month={month} />
        </>
      }
    >
      {(line) => <SalaryRow line={line} month={month} />}
    </ListScreen>
  )
}
