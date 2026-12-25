import { cva } from 'class-variance-authority'
import { messages } from '@/shared/messages'

const badgeVariants = cva('inline-flex rounded-lg px-2.5 py-1 font-bold text-base', {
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

export function StatusBadge({ status }: { status: keyof typeof messages.status }) {
  return <span className={badgeVariants({ status })}>{messages.status[status]}</span>
}
