import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'

export const cellInputClasses =
  'block h-11 w-full min-w-0 bg-transparent pb-1 font-bold text-lg outline-none disabled:opacity-70 placeholder:font-medium placeholder:text-muted-foreground xl:h-13 xl:px-3 xl:pb-0'

export type CellPlace = { isFirst: boolean; isTucked: boolean }

type CellFrameProps = CellPlace & {
  label: string
  isWide: boolean
  width?: string | undefined
  problem: string | undefined
  noteId: string
  children: ReactNode
  list?: ReactNode
}

export function CellDetail({ id, text }: { id: string; text: string | undefined }) {
  return text ? (
    <p id={id} className="pb-2 text-muted-foreground leading-snug xl:px-3">
      {text}
    </p>
  ) : null
}

export function CellFrame(props: CellFrameProps) {
  const { label, isWide, width, isFirst, isTucked, problem, noteId, children, list } =
    props
  return (
    <td
      className={cn(
        'block min-w-0 xl:table-cell xl:border-b xl:p-1 xl:align-top xl:group-last:border-b-0',
        isWide && 'col-span-full sm:col-span-2 xl:min-w-44',
        width,
        isFirst && 'mr-13 sm:mr-0',
        isTucked && 'hidden focus-within:block',
      )}
    >
      <div className="relative">
        <div
          className={cn(
            'rounded-control border-[1.5px] border-field-border bg-card px-4 pt-2 has-focus-visible:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-primary/40 xl:border-transparent xl:px-0 xl:pt-0 xl:hover:border-field-border',
            problem && 'border-destructive xl:border-destructive',
          )}
        >
          <span
            aria-hidden
            className="block break-words font-semibold text-muted-foreground leading-tight xl:hidden"
          >
            {label}
          </span>
          {children}
        </div>
        {problem ? (
          <p id={noteId} className="px-3 pt-1 pb-1 text-destructive leading-snug">
            {problem}
          </p>
        ) : null}
        {list}
      </div>
    </td>
  )
}
