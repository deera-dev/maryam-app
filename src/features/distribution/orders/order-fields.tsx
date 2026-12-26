import { Controller } from 'react-hook-form'
import { today } from '@/shared/format'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { inUse } from '@/shared/records/use-choices'
import { GoodsField } from '@/shared/sale-goods/goods-field'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { BuyerFields } from './buyer-fields'
import type { OrderFormState } from './order-form'

const texts = messages.order

type OrderFieldsProps = { form: OrderFormState; orderId?: string }

export function OrderFields({ form, orderId }: OrderFieldsProps) {
  const { control, register, watch, formState } = form
  const { errors } = formState
  const locations = useStockLocations()
  const origin = watch('location_id')

  return (
    <>
      <BuyerFields form={form} />
      <SelectField
        label={texts.from}
        error={errors.location_id?.message}
        choices={[
          { value: '', label: messages.form.choose },
          ...inUse(locations.data, origin),
        ]}
        {...register('location_id')}
      />
      {origin ? (
        <Controller
          control={control}
          name="goods"
          render={({ field, fieldState }) => (
            <GoodsField
              place={{ locationId: origin, orderId }}
              value={field.value}
              error={fieldState.error?.message}
              onChange={field.onChange}
            />
          )}
        />
      ) : (
        <p className="text-muted-foreground">{messages.delivery.pickOrigin}</p>
      )}
      {(['discount', 'shipping_fee'] as const).map((name) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field }) => (
            <MoneyField
              label={name === 'discount' ? texts.discount : texts.shippingFee}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      ))}
      {orderId ? null : (
        <>
          <SwitchField
            label={texts.payment}
            choices={toOptions(texts.payNow)}
            {...register('payment')}
          />
          {watch('payment') === 'paid' ? (
            <ChoiceField
              table="cash_accounts"
              label={texts.paidInto}
              control={control}
              name="paid_into"
            />
          ) : null}
        </>
      )}
      <FormField
        label={texts.date}
        type="date"
        max={today()}
        error={errors.ordered_on?.message}
        {...register('ordered_on')}
      />
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
