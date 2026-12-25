import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { getStockCount } from './count-requests'

export function useStockCount(countId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['stock', 'count', countId],
    queryFn: () => getStockCount(client, countId),
    enabled: countId !== '',
  })
}
