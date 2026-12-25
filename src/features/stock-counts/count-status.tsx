import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

type Status = Database['public']['Enums']['stock_count_status']

const badges = { open: 'inProgress', finished: 'done', voided: 'voided' } as const

export function CountStatus({ status }: { status: Status }) {
  return (
    <StatusBadge status={badges[status]} label={messages.stockCount.statuses[status]} />
  )
}
