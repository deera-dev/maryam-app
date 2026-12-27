import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { CardStatus } from './card-requests'

const looks = {
  at_sewer: 'inProgress',
  incomplete: 'pending',
  handed_in: 'done',
  voided: 'voided',
  late: 'pending',
} as const

export function CardStatusBadge({ status }: { status: CardStatus }) {
  return (
    <StatusBadge status={looks[status]} label={messages.sewingCard.statuses[status]} />
  )
}
