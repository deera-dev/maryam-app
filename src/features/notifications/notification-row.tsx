import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/shared/cn'
import { formatMoment } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import type { AppNotification } from './notification-requests'
import { writeCounts, writeSentence } from './notification-text'

export function NotificationRow({ notice }: { notice: AppNotification }) {
  const { id, is_read: isRead, summary_counts: counts } = notice
  const detail = counts
    ? writeCounts(counts)
    : joinFacts([notice.document_number, notice.note])

  return (
    <Link
      to="/notifications/$notificationId"
      params={{ notificationId: id }}
      className={rowClasses}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span
          className={cn(
            'break-words text-lg leading-tight tracking-tight',
            isRead ? 'font-semibold' : 'font-bold',
          )}
        >
          {writeSentence(notice)}
        </span>
        {detail ? <span className="break-words">{detail}</span> : null}
        <span className="break-words text-muted-foreground">
          {joinFacts([formatMoment(notice.created_at), notice.recorded_by_name])}
        </span>
      </span>
      {isRead ? (
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      ) : (
        <span className="mx-1 size-3 shrink-0 rounded-full bg-primary">
          <span className="sr-only">{messages.notification.statuses.unread}</span>
        </span>
      )}
    </Link>
  )
}
