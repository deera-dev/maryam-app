import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { getReseller } from './reseller-requests'

export function ResellerPurchases({ resellerId }: { resellerId: string }) {
  const client = useClient()
  const { data: reseller } = useQuery({
    queryKey: ['resellers', 'detail', resellerId],
    queryFn: () => getReseller(client, resellerId),
  })
  if (!reseller) return null
  return (
    <Button asChild variant="outline">
      <Link to="/customers/$customerId" params={{ customerId: reseller.customer_id }}>
        {messages.customer.open}
      </Link>
    </Button>
  )
}
