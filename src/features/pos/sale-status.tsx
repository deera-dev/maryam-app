import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

type Status = Database['public']['Enums']['sale_status']

const badges = { paid: 'done', returned: 'pending', voided: 'voided' } as const

export function SaleStatus({ status }: { status: Status }) {
  return <StatusBadge status={badges[status]} label={messages.sale.statuses[status]} />
}
