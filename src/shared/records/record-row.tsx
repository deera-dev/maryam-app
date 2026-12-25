import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

export const rowClasses =
  '-mx-4 flex min-h-20 items-center gap-3.5 px-4 py-3 outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset'

type RecordRowProps = {
  name: string
  detail?: string | undefined
  archived?: boolean
  badge?: ReactNode
  code?: string
  amount?: { value: string; unit: string }
}

export function RecordRow({
  name,
  detail,
  archived = false,
  badge,
  code,
  amount,
}: RecordRowProps) {
  return (
    <>
      {code ? (
        <span className="satin-soft flex size-14 shrink-0 items-center justify-center rounded-control font-display text-lg">
          {code}
        </span>
      ) : null}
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
      {amount ? (
        <span className="flex shrink-0 flex-col items-end leading-tight">
          <span className="font-bold text-2xl">{amount.value}</span>
          <span className="text-muted-foreground">{amount.unit}</span>
        </span>
      ) : (
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      )}
    </>
  )
}
