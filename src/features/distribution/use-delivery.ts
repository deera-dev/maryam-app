import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { getDelivery } from './delivery-requests'

export function useDelivery(deliveryId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['stock', 'delivery', deliveryId],
    queryFn: () => getDelivery(client, deliveryId),
  })
}
