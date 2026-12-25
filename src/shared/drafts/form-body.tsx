import type { ComponentProps, ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { moveToNextField } from './next-field'

type FormBodyProps = ComponentProps<'form'> & { bar: ReactNode; disabled: boolean }

export function FormBody({ bar, disabled, children, ...props }: FormBodyProps) {
  return (
    <form
      noValidate
      className="flex w-full max-w-md flex-col gap-5"
      onKeyDown={moveToNextField}
      {...props}
    >
      {bar}
      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-5">
        {children}
      </fieldset>
      {disabled ? null : (
        <p className="hidden text-muted-foreground lg:pointer-fine:block">
          {messages.form.keys}
        </p>
      )}
    </form>
  )
}
