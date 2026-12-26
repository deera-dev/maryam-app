import type { ComponentProps } from 'react'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { SelectField } from '@/shared/ui/select-field'

type AccountFieldProps = Omit<ComponentProps<typeof SelectField>, 'choices' | 'value'> & {
  value: string
}

export function AccountField(props: AccountFieldProps) {
  const accounts = useChoices('cash_accounts')
  const choices = inUse(accounts.data, props.value)
  return (
    <SelectField
      {...(accounts.data && choices.length === 0
        ? { hint: messages.cash.noAccounts }
        : {})}
      {...props}
      choices={[{ value: '', label: messages.form.choose }, ...choices]}
    />
  )
}
