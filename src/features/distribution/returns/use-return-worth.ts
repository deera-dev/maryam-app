import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { previewOrderReturn } from './order-return-requests'
import { toReturnedItems } from './return-rules'

const nothing = { total: 0, money_back: 0 }

export function useReturnWorth(orderId: string, content: string) {
  const client = useClient()
  const items = toReturnedItems(content)
  const worth = useQuery({
    queryKey: ['sales_orders', 'return-worth', orderId, items],
    queryFn: () => previewOrderReturn(client, orderId, items),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  })
  return items.length > 0 ? (worth.data ?? nothing) : nothing
}
