import { type ComponentProps, useId } from 'react'
import { cn } from '@/shared/cn'
import { describeField, FieldFrame, type FieldTexts } from './field-frame'
import { controlClasses } from './form-field'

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
        className={cn(controlClasses, className)}
        {...describeField(id, texts)}
        {...props}
      >
        {choices.map(({ value, label: text }) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </FieldFrame>
  )
}
