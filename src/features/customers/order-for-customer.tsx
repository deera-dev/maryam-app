import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { Customer } from '@/shared/customers/customer-requests'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

export function OrderForCustomer({ customer }: { customer: Customer }) {
  const [reseller] = customer.resellers
  return (
    <Button asChild className="self-start">
      <Link
        to="/orders/new"
        search={reseller ? { reseller: reseller.id } : { customer: customer.id }}
      >
        <Plus aria-hidden className="size-5" />
        {messages.order.add}
      </Link>
    </Button>
  )
}
