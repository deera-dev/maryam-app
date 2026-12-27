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

export function describeCard(status: CardStatus, isInspected = false) {
  const texts = messages.sewingCard
  return status === 'handed_in' && isInspected ? texts.inspected : texts.statuses[status]
}

export function CardStatusBadge(card: { status: CardStatus; isInspected?: boolean }) {
  return (
    <StatusBadge
      status={looks[card.status]}
      label={describeCard(card.status, card.isInspected)}
    />
  )
}
