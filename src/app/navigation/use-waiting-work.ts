import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { waitingPages } from './waiting-pages'

export function useWaitingWork() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['waiting-work', brand.id],
    queryFn: async () => {
      const { data, error } = await client.rpc('my_waiting_work', { brand_id: brand.id })
      if (error) throw error
      return data.filter(({ kind }) => kind in waitingPages)
    },
  })
}
