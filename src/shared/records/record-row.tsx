import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { ArchivedBadge } from './archived-badge'

export const cardLayout = 'flex flex-col gap-2.5'
export const tileLayout = 'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'
const rising =
  'slide-in-from-bottom-4 animate-in duration-500 ease-spring motion-reduce:animate-none'
export const cardListClasses = `${rising} ${cardLayout}`
export const tileListClasses = `${rising} ${tileLayout}`
export const cardClasses = 'panel press overflow-hidden px-4'
export const rowClasses =
  '-mx-4 flex min-h-21 items-center gap-3.5 px-4 py-3 outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset'

type RecordRowProps = {
  name: string
  detail?: string | undefined
  note?: string | undefined
  archived?: boolean
  badge?: ReactNode
  code?: string
  amount?: { value: string; unit: string }
  isLink?: boolean
}

export function RecordRow({
  name,
  detail,
  note,
  archived = false,
  badge,
  code,
  amount,
  isLink = true,
}: RecordRowProps) {
  return (
    <>
      {code ? (
        <span className="satin -ml-1 flex size-15 shrink-0 items-center justify-center rounded-[1.25rem] bg-tile tile-lift font-bold text-lg">
          {code}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg leading-tight tracking-tight">
          {name}
        </span>
        {detail ? (
          <span className="break-words text-muted-foreground">{detail}</span>
        ) : null}
        {note ? (
          <span className="break-words font-semibold text-primary">{note}</span>
        ) : null}
      </span>
      {badge}
      {archived ? <ArchivedBadge /> : null}
      {amount ? (
        <span className="flex shrink-0 flex-col items-end leading-tight">
          <span className="title text-2xl">{amount.value}</span>
          <span className="text-muted-foreground">{amount.unit}</span>
        </span>
      ) : null}
      {isLink && !amount ? (
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      ) : null}
    </>
  )
}
