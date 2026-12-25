import type { ComponentProps, ReactNode } from 'react'

type FormBodyProps = ComponentProps<'form'> & { bar: ReactNode; disabled: boolean }

export function FormBody({ bar, disabled, children, ...props }: FormBodyProps) {
  return (
    <form noValidate className="flex w-full max-w-md flex-col gap-5" {...props}>
      {bar}
      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-5">
        {children}
      </fieldset>
    </form>
  )
}
