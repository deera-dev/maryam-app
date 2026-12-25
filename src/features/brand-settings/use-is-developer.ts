import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'

export function useIsDeveloper() {
  const client = useClient()
  const { brand, username } = useCurrentStaff()
  const found = useQuery({
    queryKey: ['staff', 'is-developer', brand.id, username],
    enabled: brand.is_owner,
    queryFn: async () => {
      const { data } = await client
        .rpc('list_staff', { brand_id: brand.id, search: username })
        .throwOnError()
      return data.some((staff) => staff.username === username && staff.is_developer)
    },
  })
  return found.data === true
}
