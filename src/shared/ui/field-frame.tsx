import type { ReactNode } from 'react'

export type FieldTexts = {
  label: string
  hint?: string | undefined
  error?: string | undefined
}

type FieldFrameProps = FieldTexts & { id: string; children: ReactNode }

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
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children}
      {note ? (
        <p
          id={`${id}-note`}
          className={error ? 'text-destructive' : 'text-muted-foreground'}
        >
          {note}
        </p>
      ) : null}
    </div>
  )
}
