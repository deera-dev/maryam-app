import { type ComponentProps, useId } from 'react'
import { cn } from '@/shared/cn'
import { controlClasses, describeField, FieldFrame, type FieldTexts } from './field-frame'

type TextAreaFieldProps = ComponentProps<'textarea'> & FieldTexts

export function TextAreaField({
  label,
  hint,
  error,
  className,
  ...props
}: TextAreaFieldProps) {
  const id = useId()
  const texts = { label, hint, error }
  return (
    <FieldFrame id={id} {...texts}>
      <textarea
        rows={3}
        className={cn(
          controlClasses,
          'field-sizing-content h-auto min-h-28 pt-9 pb-3',
          className,
        )}
        {...describeField(id, texts)}
        {...props}
      />
    </FieldFrame>
  )
}
