import { Minus, Plus } from 'lucide-react'
import { useId } from 'react'
import { messages } from '@/shared/messages'

const buttonClasses =
  'press flex size-13 shrink-0 items-center justify-center rounded-full bg-wash text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 disabled:opacity-40'

type StepperProps = {
  label: string
  hint?: string
  value: number
  max: number
  onChange: (value: number) => void
}

export function Stepper({ label, hint, value, max, onChange }: StepperProps) {
  const id = useId()
  const change = (next: number) => onChange(Math.min(Math.max(next, 0), max))
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="flex min-w-0 flex-col">
        <span className="break-words font-bold text-lg leading-tight">{label}</span>
        {hint ? (
          <span id={`${id}-hint`} className="text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </label>
      <span className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={messages.stepper.less.replace('{name}', label)}
          disabled={value <= 0}
          className={buttonClasses}
          onClick={() => change(value - 1)}
        >
          <Minus aria-hidden className="size-6" />
        </button>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="title h-13 w-14 rounded-2xl bg-transparent text-center text-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
          value={String(value)}
          onFocus={({ target }) => target.select()}
          onChange={({ target }) => change(Number(target.value.replace(/\D/g, '')))}
        />
        <button
          type="button"
          aria-label={messages.stepper.more.replace('{name}', label)}
          disabled={value >= max}
          className={buttonClasses}
          onClick={() => change(value + 1)}
        >
          <Plus aria-hidden className="size-6" />
        </button>
      </span>
    </div>
  )
}
