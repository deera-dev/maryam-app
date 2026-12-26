import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { SalaryStatus } from './salary-requests'

const looks = { unset: 'draft', unpaid: 'pending', paid: 'done' } as const

export function SalaryStatusBadge({ status }: { status: SalaryStatus }) {
  return <StatusBadge status={looks[status]} label={messages.salary.statuses[status]} />
}
