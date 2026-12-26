import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { getOrderOfCut } from './model-requests'

export function OrderOfCut({ modelId }: { modelId: string }) {
  const client = useClient()
  const { data: orderId } = useQuery({
    queryKey: ['work_orders', 'of-cut', modelId],
    queryFn: () => getOrderOfCut(client, modelId),
  })
  if (!orderId) return null
  return (
    <Button asChild variant="outline">
      <Link to="/cutting/orders/$orderId" params={{ orderId }}>
        {messages.productModel.openOrder}
      </Link>
    </Button>
  )
}
