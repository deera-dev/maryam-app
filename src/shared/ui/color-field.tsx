import { type ComponentProps, useId } from 'react'
import { controlClasses, describeField, FieldFrame, type FieldTexts } from './field-frame'

type ColorFieldProps = Omit<ComponentProps<'input'>, 'type'> & FieldTexts

export function ColorField({ label, hint, error, ...props }: ColorFieldProps) {
  const id = useId()
  const texts = { label, hint, error }
  return (
    <FieldFrame id={id} {...texts}>
      <input
        type="color"
        className={`${controlClasses} cursor-pointer pt-9 pb-3`}
        {...describeField(id, texts)}
        {...props}
      />
    </FieldFrame>
  )
}
