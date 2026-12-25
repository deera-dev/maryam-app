import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'

export const statusFilter = {
  id: 'statuses' as const,
  label: messages.settings.statusLabel,
  options: toOptions(messages.settings.status),
}
