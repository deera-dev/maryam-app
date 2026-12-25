import { type ComponentProps, useId } from 'react'
import { describeField, FieldFrame, type FieldTexts } from './field-frame'
import { controlClasses } from './form-field'

type ColorFieldProps = Omit<ComponentProps<'input'>, 'type'> & FieldTexts

export function ColorField({ label, hint, error, ...props }: ColorFieldProps) {
  const id = useId()
  const texts = { label, hint, error }
  return (
    <FieldFrame id={id} {...texts}>
      <input
        type="color"
        className={`${controlClasses} cursor-pointer p-2`}
        {...describeField(id, texts)}
        {...props}
      />
    </FieldFrame>
  )
}
