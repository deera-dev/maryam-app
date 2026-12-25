import { ChevronDown } from 'lucide-react'
import { type ComponentProps, useId } from 'react'
import { cn } from '@/shared/cn'
import { controlClasses, describeField, FieldFrame, type FieldTexts } from './field-frame'

type SelectFieldProps = ComponentProps<'select'> &
  FieldTexts & { choices: { value: string; label: string }[] }

export function SelectField({
  label,
  hint,
  error,
  choices,
  className,
  ...props
}: SelectFieldProps) {
  const id = useId()
  const texts = { label, hint, error }
  return (
    <FieldFrame id={id} {...texts}>
      <select
        className={cn(controlClasses, 'appearance-none pr-11', className)}
        {...describeField(id, texts)}
        {...props}
      >
        {choices.map(({ value, label: text }) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-4 bottom-6 size-6 text-primary"
      />
    </FieldFrame>
  )
}
