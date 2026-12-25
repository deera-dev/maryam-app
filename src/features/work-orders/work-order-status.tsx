import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

type Status = Database['public']['Enums']['work_order_status']

const badges = { uncut: 'pending', cut: 'done', voided: 'voided' } as const

export function WorkOrderStatus({ status }: { status: Status }) {
  return (
    <StatusBadge status={badges[status]} label={messages.workOrder.statuses[status]} />
  )
}
