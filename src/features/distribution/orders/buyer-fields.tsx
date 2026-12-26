import { Controller } from 'react-hook-form'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { DebtNotice } from '../resellers/reseller-debt'
import { ResellerPicker } from '../resellers/reseller-picker'
import type { OrderFormState } from './order-form'

const texts = messages.order

export function BuyerFields({ form }: { form: OrderFormState }) {
  const { control, register, watch, formState } = form
  const { errors } = formState
  return (
    <>
      <SwitchField
        label={texts.kind}
        choices={toOptions(texts.kinds)}
        {...register('kind')}
      />
      {watch('kind') === 'regional' ? (
        <Controller
          control={control}
          name="reseller_id"
          render={({ field, fieldState }) => (
            <>
              <ResellerPicker
                resellerId={field.value}
                error={fieldState.error?.message}
                onPick={field.onChange}
              />
              <DebtNotice resellerId={field.value} />
            </>
          )}
        />
      ) : (
        <>
          <FormField
            label={texts.customer}
            autoComplete="off"
            error={errors.customer_name?.message}
            {...register('customer_name')}
          />
          <FormField
            label={texts.phone}
            hint={messages.order.optional}
            type="tel"
            autoComplete="off"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <TextAreaField
            label={texts.address}
            hint={messages.order.optional}
            error={errors.address?.message}
            {...register('address')}
          />
        </>
      )}
    </>
  )
}
