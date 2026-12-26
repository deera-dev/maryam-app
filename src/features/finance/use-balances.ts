import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { today } from '@/shared/format'
import { getCashBalances, type Period } from './cash-requests'

export function useBalances(period?: Period) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { from_day, until_day } = period ?? { from_day: today(), until_day: today() }
  return useQuery({
    queryKey: ['cash', 'balances', brand.id, from_day, until_day],
    queryFn: () => getCashBalances(client, brand.id, { from_day, until_day }),
  })
}

export function sumOf<Row>(rows: Row[], read: (row: Row) => number) {
  return rows.reduce((sum, row) => sum + read(row), 0)
}
