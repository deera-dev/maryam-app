import type { ComponentProps } from 'react'

export function AccountForm(props: ComponentProps<'form'>) {
  return <form noValidate className="flex w-full max-w-sm flex-col gap-5" {...props} />
}
