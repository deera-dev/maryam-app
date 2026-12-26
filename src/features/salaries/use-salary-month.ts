import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { getSalaryMonth } from './salary-requests'

export function useSalaryMonth() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['salaries', 'month', brand.id],
    queryFn: () => getSalaryMonth(client, brand.id),
  })
}
