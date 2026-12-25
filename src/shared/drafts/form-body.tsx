import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { moveToNextField } from './next-field'

type FormBodyProps = ComponentProps<'form'> & {
  bar: ReactNode
  disabled: boolean
  isWide: boolean | undefined
}

export function FormBody(props: FormBodyProps) {
  const { bar, disabled, isWide = false, children, ...rest } = props
  return (
    <form
      noValidate
      className={cn('flex w-full flex-col gap-5', !isWide && 'max-w-md')}
      onKeyDown={moveToNextField}
      {...rest}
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
