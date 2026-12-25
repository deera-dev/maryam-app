import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { listPayItems } from './payroll-requests'

export type PayItemsOf = { workerId: string; payday: string; slipId?: string }

export function usePayItems(items: PayItemsOf) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['payroll', 'items', brand.id, items],
    queryFn: () => listPayItems(client, brand.id, items),
  })
}
