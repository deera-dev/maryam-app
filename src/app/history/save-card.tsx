import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { formatDayAndTime } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ChangeList } from './change-list'
import { describePermission, describeSave, reasonOf, titleOf } from './describe-save'
import type { Save } from './history-requests'

const texts = messages.historyList
const titleClasses = 'break-words font-bold text-lg leading-tight tracking-tight'
const wholeCardClasses =
  'outline-none after:absolute after:-inset-x-4 after:inset-y-0 focus-visible:after:rounded-card focus-visible:after:ring-[3px] focus-visible:after:ring-primary/50 focus-visible:after:ring-inset'

export function SaveCard({ save }: { save: Save }) {
  const told = describeSave(save)
  const title = titleOf(told)
  const reason = reasonOf(save)
  const device = save.device?.includes('Unknown') ? null : save.device

  return (
    <article className="relative flex flex-col gap-2 py-4">
      <h2 className={titleClasses}>
        {told.page ? (
          <Link
            {...told.page}
            className={`flex items-start justify-between gap-3 ${wholeCardClasses}`}
          >
            <span className="min-w-0">{title}</span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        ) : (
          title
        )}
      </h2>
      <ChangeList save={save} mainName={told.name} changes={told.changes} />
      {reason ? (
        <p className="break-words">
          {messages.history.reason.replace('{reason}', reason)}
        </p>
      ) : null}
      <p className="break-words text-muted-foreground">
        {joinFacts([
          texts.by
            .replace('{name}', save.staff_name ?? texts.app)
            .replace('{time}', formatDayAndTime(save.occurred_at)),
          describePermission(save),
          device,
        ])}
      </p>
    </article>
  )
}
