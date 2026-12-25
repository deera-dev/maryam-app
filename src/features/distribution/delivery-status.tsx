import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

type Status = Database['public']['Enums']['delivery_status']

const badges = {
  sent: 'inProgress',
  difference: 'pending',
  received: 'done',
  voided: 'voided',
} as const

export function DeliveryStatus({ status }: { status: Status }) {
  return (
    <StatusBadge status={badges[status]} label={messages.delivery.statuses[status]} />
  )
}
