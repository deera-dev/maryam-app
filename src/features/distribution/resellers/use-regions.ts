import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { listRegions } from './reseller-requests'

export function useRegions() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data = [] } = useQuery({
    queryKey: ['resellers', 'regions', brand.id],
    queryFn: () => listRegions(client, brand.id),
  })
  return data.map((region) => ({ value: region, label: region }))
}
