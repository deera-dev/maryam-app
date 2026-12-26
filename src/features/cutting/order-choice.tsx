import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

export function OrderChoice() {
  return (
    <Button asChild variant="outline" className="sm:self-start">
      <Link to="/cutting/orders">{messages.workOrder.fromOrder}</Link>
    </Button>
  )
}
