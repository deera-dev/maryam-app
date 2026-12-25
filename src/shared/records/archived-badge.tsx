import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

export function ArchivedBadge() {
  return <StatusBadge status="draft" label={messages.settings.status.archived} />
}
