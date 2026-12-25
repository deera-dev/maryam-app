import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { PageTabs } from '@/shared/list/page-tabs'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

export function FabricTabs() {
  return (
    <PageTabs
      label={messages.fabric.title}
      tabs={[
        { to: '/fabrics', label: messages.fabric.stock },
        { to: '/fabrics/lots', label: messages.fabricLot.short },
      ]}
    />
  )
}

export function ReceiveFabricLink() {
  return (
    <Button asChild className="sm:self-start">
      <Link to="/fabrics/receive">
        <Plus aria-hidden className="size-5" />
        {messages.receiveFabric.title}
      </Link>
    </Button>
  )
}
