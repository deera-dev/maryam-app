import { Controller } from 'react-hook-form'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { SwitchField } from '@/shared/ui/switch-field'
import { DebtNotice } from '../resellers/reseller-debt'
import { ResellerPicker } from '../resellers/reseller-picker'
import { OnlineBuyerFields } from './online-buyer-fields'
import type { OrderFormState } from './order-form'

const texts = messages.order

export function BuyerFields({ form }: { form: OrderFormState }) {
  const { control, register, watch } = form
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
        <OnlineBuyerFields form={form} />
      )}
    </>
  )
}
