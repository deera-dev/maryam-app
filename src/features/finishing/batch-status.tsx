import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

const badges = { sent: 'inProgress', received: 'done', voided: 'voided' } as const

type Status = Database['public']['Enums']['finishing_batch_status']

export function BatchStatus({ status }: { status: Status }) {
  return (
    <StatusBadge
      status={badges[status]}
      label={messages.finishingBatch.statuses[status]}
    />
  )
}
