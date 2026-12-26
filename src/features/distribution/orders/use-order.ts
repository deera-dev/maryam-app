import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { getOrder } from './order-requests'

export function useOrder(orderId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['sales_orders', 'detail', orderId],
    queryFn: () => getOrder(client, orderId),
  })
}
