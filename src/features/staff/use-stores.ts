import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { loadStores } from './staff-requests'

export function useStores(brandId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['stores', brandId],
    queryFn: () => loadStores(client, brandId),
  })
}
