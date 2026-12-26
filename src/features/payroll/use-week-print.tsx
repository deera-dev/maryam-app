import { type UseQueryResult, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { RetryPage } from '@/shared/retry-message'
import { listPayroll } from './payroll-requests'
import { listPayrollCuts, listPayrollDays, listPayrollExtras } from './report-requests'

export function useWeekPrint(payday: string) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['payroll', 'print', brand.id, payday],
    queryFn: async () => {
      const [lines, days, extras, cuts] = await Promise.all([
        listPayroll(client, brand.id, payday),
        listPayrollDays(client, brand.id, payday),
        listPayrollExtras(client, brand.id, payday),
        listPayrollCuts(client, brand.id, payday),
      ])
      return { lines, days, extras, cuts }
    },
    refetchOnWindowFocus: false,
  })
}

export function WeekPrintState({ week }: { week: UseQueryResult<unknown> }) {
  return week.isError ? (
    <RetryPage error={week.error} onRetry={() => week.refetch()} />
  ) : (
    <LoadingPage />
  )
}
