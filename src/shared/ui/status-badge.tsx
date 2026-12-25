import { cva } from 'class-variance-authority'
import { messages } from '@/shared/messages'

const badgeVariants = cva('inline-flex rounded-full px-3.5 py-1 font-bold text-base', {
  variants: {
    status: {
      draft: 'bg-status-draft text-status-draft-text',
      pending: 'bg-status-pending text-status-pending-text',
      inProgress: 'bg-status-progress text-status-progress-text',
      done: 'bg-status-done text-status-done-text',
      voided: 'bg-status-voided text-status-voided-text',
    },
  },
})

type StatusBadgeProps = { status: keyof typeof messages.status; label?: string }

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span className={badgeVariants({ status })}>{label ?? messages.status[status]}</span>
  )
}
