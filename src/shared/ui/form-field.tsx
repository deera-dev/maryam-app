import { Eye, EyeOff } from 'lucide-react'
import { type ComponentProps, useId, useState } from 'react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'

type FormFieldProps = ComponentProps<'input'> & {
  label: string
  hint?: string | undefined
  error?: string | undefined
}

export const controlClasses =
  'h-13 w-full min-w-0 rounded-control border border-field-border bg-field px-4 font-semibold text-base outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-invalid:border-destructive'

export function FormField({ label, hint, error, className, ...props }: FormFieldProps) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)
  const isPassword = props.type === 'password'
  const note = error ?? hint

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={cn(controlClasses, isPassword && 'pr-13', className)}
          aria-invalid={!!error}
          aria-describedby={note ? `${id}-note` : undefined}
          {...props}
          {...(isPassword && revealed ? { type: 'text' } : {})}
        />
        {isPassword ? (
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex w-13 items-center justify-center rounded-control outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
            aria-label={
              revealed ? messages.field.hidePassword : messages.field.showPassword
            }
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? (
              <EyeOff aria-hidden className="size-5" />
            ) : (
              <Eye aria-hidden className="size-5" />
            )}
          </button>
        ) : null}
      </div>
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
