import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { PayStatus } from './payroll-requests'

const looks = {
  open: 'draft',
  unpaid: 'pending',
  paid: 'done',
  voided: 'voided',
} as const

export function PayStatusBadge({ status }: { status: PayStatus }) {
  return <StatusBadge status={looks[status]} label={messages.payroll.statuses[status]} />
}
