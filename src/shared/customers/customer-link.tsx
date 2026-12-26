import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { orderReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { getBuyerId } from './customer-requests'

type CustomerLinkProps = { table: 'sales' | 'sales_orders'; documentId: string }

export function CustomerLink({ table, documentId }: CustomerLinkProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data: customerId } = useQuery({
    queryKey: [table, 'buyer', documentId],
    queryFn: () => getBuyerId(client, table, documentId),
    enabled: holdsRole(brand, orderReaders),
  })
  if (!customerId) return null
  return (
    <Button asChild variant="outline" className="self-start">
      <Link to="/customers/$customerId" params={{ customerId }}>
        {messages.customer.open}
      </Link>
    </Button>
  )
}
