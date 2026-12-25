import { useWatch } from 'react-hook-form'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import type { WorkerFormState } from './worker-fields'

const texts = messages.worker

export function AccountFields({ form }: { form: WorkerFormState }) {
  const { register, control, formState } = form
  const { errors } = formState
  const kind = useWatch({ control, name: 'account_kind' })

  return (
    <>
      <SelectField
        label={texts.account}
        choices={[
          { value: '', label: texts.noAccount },
          ...toOptions(texts.accountKinds),
        ]}
        {...register('account_kind')}
      />
      {kind ? (
        <>
          <FormField
            label={texts.provider}
            hint={texts.providerHint}
            autoComplete="off"
            error={errors.provider?.message}
            {...register('provider')}
          />
          <FormField
            label={texts.accountNumber}
            inputMode="numeric"
            autoComplete="off"
            error={errors.account_number?.message}
            {...register('account_number')}
          />
          <FormField
            label={texts.accountHolder}
            autoComplete="off"
            error={errors.account_holder?.message}
            {...register('account_holder')}
          />
        </>
      ) : null}
    </>
  )
}
