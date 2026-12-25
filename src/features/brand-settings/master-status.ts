import { messages } from '@/shared/messages'

export const statusFilter = {
  id: 'statuses' as const,
  label: messages.settings.statusLabel,
  options: Object.entries(messages.settings.status).map(([value, label]) => ({
    value,
    label,
  })),
}
