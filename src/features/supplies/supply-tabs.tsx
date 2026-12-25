import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { PageTabs } from '@/shared/list/page-tabs'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

export function SupplyTabs() {
  return (
    <PageTabs
      label={messages.supply.title}
      tabs={[
        { to: '/supplies', label: messages.supply.stock },
        { to: '/supplies/purchases', label: messages.supplyPurchase.tab },
        { to: '/supplies/usages', label: messages.supplyUsage.tab },
      ]}
    />
  )
}

export function BuySupplyLink() {
  return (
    <Button asChild className="sm:self-start">
      <Link to="/supplies/buy">
        <Plus aria-hidden className="size-5" />
        {messages.buySupply.title}
      </Link>
    </Button>
  )
}
