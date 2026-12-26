import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

type Status = Database['public']['Enums']['cash_closing_status']

const badges = {
  even: 'done',
  unchecked: 'pending',
  checked: 'done',
  voided: 'voided',
} as const

export function ClosingStatus({ status }: { status: Status }) {
  return (
    <StatusBadge status={badges[status]} label={messages.cashClosing.statuses[status]} />
  )
}
