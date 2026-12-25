import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { PaymentFields } from '@/shared/purchases/payment-fields'
import { ChoiceField } from '@/shared/records/choice-field'
import { SupplyPicker } from '@/shared/supplies/supply-picker'
import { getSupply } from '@/shared/supplies/supply-queries'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { getLastSupplyPurchase } from './buy-requests'
import type { BuyInput, BuyOutput } from './buy-rules'

const texts = messages.buySupply

export function BuyFields(props: { form: UseFormReturn<BuyInput, unknown, BuyOutput> }) {
  const { register, control, watch, getValues, setValue, formState } = props.form
  const { errors } = formState
  const client = useClient()
  const { brand } = useCurrentStaff()
  const supplyId = watch('supply_id')
  const supply = useQuery({
    queryKey: ['supplies', 'chosen', supplyId],
    queryFn: () => getSupply(client, supplyId),
    enabled: supplyId !== '',
  })
  const chosen = supplyId ? supply.data : null

  async function pickSupply(id: string) {
    if (getValues('supply_id') === id) return
    setValue('supply_id', id, { shouldValidate: true })
    const last = await getLastSupplyPurchase(client, brand.id, id).catch(() => null)
    if (!last || getValues('supply_id') !== id) return
    setValue('supplier_id', last.supplier_id)
    setValue('payment', last.payment)
    if (last.cash_account_id) setValue('cash_account_id', last.cash_account_id)
  }

  return (
    <>
      <SupplyPicker
        label={texts.supply}
        chosen={chosen?.name ?? null}
        error={errors.supply_id?.message}
        onPick={pickSupply}
      />
      {chosen ? null : (
        <Button asChild variant="link" size="inline" className="self-start">
          <Link to="/supplies/new" state={{ comesBack: true }}>
            {texts.newSupply}
          </Link>
        </Button>
      )}
      <FormField
        label={
          chosen
            ? texts.quantityIn.replace(
                '{unit}',
                messages.supply.units[chosen.unit].toLowerCase(),
              )
            : messages.purchase.quantity
        }
        inputMode="decimal"
        autoComplete="off"
        error={errors.quantity?.message}
        {...register('quantity')}
      />
      <Controller
        control={control}
        name="total_price"
        render={({ field, fieldState }) => (
          <MoneyField
            {...field}
            label={texts.totalPrice}
            hint={texts.totalPriceHint}
            error={fieldState.error?.message}
          />
        )}
      />
      <ChoiceField
        table="suppliers"
        label={messages.purchase.supplier}
        control={control}
        name="supplier_id"
      />
      <PaymentFields form={props.form} />
    </>
  )
}
