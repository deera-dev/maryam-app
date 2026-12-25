import { Eye, EyeOff } from 'lucide-react'
import { type ComponentProps, useId, useState } from 'react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { describeField, FieldFrame, type FieldTexts } from './field-frame'

type FormFieldProps = ComponentProps<'input'> & FieldTexts

export const controlClasses =
  'h-13 w-full min-w-0 rounded-control border border-field-border bg-field px-4 font-semibold text-base outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 disabled:opacity-70 aria-invalid:border-destructive'

export function FormField({ label, hint, error, className, ...props }: FormFieldProps) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)
  const isPassword = props.type === 'password'
  const texts = { label, hint, error }

  return (
    <FieldFrame id={id} {...texts}>
      <div className="relative">
        <input
          className={cn(controlClasses, isPassword && 'pr-13', className)}
          {...describeField(id, texts)}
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
    </FieldFrame>
  )
}
