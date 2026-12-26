import { Controller, type UseFormReturn } from 'react-hook-form'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SwitchField } from '@/shared/ui/switch-field'
import {
  addUpSale,
  discountKinds,
  likelyCash,
  paymentMethods,
  type SaleInput,
  type SaleOutput,
} from './sale-rules'

const texts = messages.sale

type PayFieldsProps = { form: UseFormReturn<SaleInput, unknown, SaleOutput> }

export function PayFields({ form }: PayFieldsProps) {
  const { register, control, watch, setValue } = form
  const { subtotal, discount, total, change } = addUpSale(watch())
  const isCash = watch('payment_method') === 'cash'
  const isPercent = watch('discount_kind') === 'percent'

  return (
    <>
      <SwitchField
        label={texts.payment}
        choices={paymentMethods.map((value) => ({ value, label: texts.methods[value] }))}
        {...register('payment_method')}
      />
      {isCash ? (
        <Controller
          control={control}
          name="cash_received"
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-3">
              <MoneyField
                label={texts.received}
                hint={texts.receivedHint}
                error={fieldState.error?.message}
                value={field.value}
                onChange={field.onChange}
              />
              <div className="flex flex-wrap gap-2">
                {likelyCash(total).map((amount) => (
                  <Button
                    key={amount}
                    variant="outline"
                    size="sm"
                    onClick={() => field.onChange(String(amount))}
                  >
                    {amount === total ? texts.exact : formatRupiah(amount)}
                  </Button>
                ))}
              </div>
              {change > 0 ? (
                <p role="status" className="flex flex-wrap justify-between gap-x-4 px-1">
                  <span className="font-bold">{texts.change}</span>
                  <span className="title text-2xl">{formatRupiah(change)}</span>
                </p>
              ) : null}
            </div>
          )}
        />
      ) : null}
      <SwitchField
        label={texts.discountKind}
        choices={discountKinds.map((value) => ({
          value,
          label: texts.discountKinds[value],
        }))}
        {...register('discount_kind', { onChange: () => setValue('discount', '') })}
      />
      <Controller
        control={control}
        name="discount"
        render={({ field, fieldState }) =>
          isPercent ? (
            <FormField
              label={texts.discountPercent}
              inputMode="numeric"
              autoComplete="off"
              hint={discount > 0 ? formatRupiah(discount) : undefined}
              error={fieldState.error?.message}
              value={field.value}
              onChange={({ target }) =>
                field.onChange(target.value.replace(/\D/g, '').slice(0, 2))
              }
            />
          ) : (
            <MoneyField
              label={texts.discount}
              error={fieldState.error?.message}
              value={field.value}
              onChange={field.onChange}
            />
          )
        }
      />
      {discount > 0 ? (
        <p className="px-5 text-muted-foreground">
          {texts.beforeDiscount.replace('{amount}', formatRupiah(subtotal))}
        </p>
      ) : null}
    </>
  )
}
