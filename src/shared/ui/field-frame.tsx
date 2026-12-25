import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'

export type FieldTexts = {
  label: string
  hint?: string | undefined
  error?: string | undefined
}

type FieldFrameProps = FieldTexts & { id: string; children: ReactNode }

export const controlClasses =
  'block h-19 w-full min-w-0 rounded-control bg-transparent px-5 pt-8 pb-2 font-bold text-lg outline-none disabled:opacity-70'

export function describeField(id: string, { hint, error }: FieldTexts) {
  return {
    id,
    'aria-invalid': !!error,
    'aria-describedby': (error ?? hint) ? `${id}-note` : undefined,
  }
}

export function FieldFrame({ id, label, hint, error, children }: FieldFrameProps) {
  const note = error ?? hint
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div
        className={cn(
          'grid grid-cols-[minmax(0,1fr)] rounded-control border-[1.5px] border-field-border bg-card *:[grid-area:1/1] has-focus-visible:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-primary/40',
          error && 'border-destructive',
        )}
      >
        <label
          htmlFor={id}
          className="pointer-events-none z-1 break-words px-5 pt-3 pb-11 font-semibold text-muted-foreground leading-tight"
        >
          {label}
        </label>
        <div className="relative self-end">{children}</div>
      </div>
      {note ? (
        <p
          id={`${id}-note`}
          className={cn('px-5', error ? 'text-destructive' : 'text-muted-foreground')}
        >
          {note}
        </p>
      ) : null}
    </div>
  )
}
