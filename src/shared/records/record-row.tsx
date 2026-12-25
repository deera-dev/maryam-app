import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

export const rowClasses =
  'flex min-h-18 items-center gap-3 py-3 outline-none hover:bg-field focus-visible:ring-[3px] focus-visible:ring-primary/50'

type RecordRowProps = {
  name: string
  detail?: string | undefined
  archived?: boolean
  badge?: ReactNode
}

export function RecordRow({ name, detail, archived = false, badge }: RecordRowProps) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg">{name}</span>
        {detail ? (
          <span className="break-words text-muted-foreground">{detail}</span>
        ) : null}
      </span>
      {badge}
      {archived ? (
        <StatusBadge status="draft" label={messages.settings.status.archived} />
      ) : null}
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </>
  )
}
