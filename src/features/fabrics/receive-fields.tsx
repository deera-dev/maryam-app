import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { fabricName } from '@/shared/fabrics/fabric-names'
import { FabricPicker } from '@/shared/fabrics/fabric-picker'
import { getFabric } from '@/shared/fabrics/fabric-queries'
import { messages } from '@/shared/messages'
import { PaymentFields } from '@/shared/purchases/payment-fields'
import { ChoiceField } from '@/shared/records/choice-field'
import { Button } from '@/shared/ui/button'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { PurchaseTotal } from './purchase-total'
import { QuantitiesField } from './quantities-field'
import type { ReceiveInput, ReceiveOutput } from './receive-rules'
import { usePickFabric } from './use-pick-fabric'

const texts = messages.receiveFabric
const lengthUnits = (['yard', 'meter', 'centimeter'] as const).map((value) => ({
  value,
  label: texts.units[value],
}))
export type ReceiveForm = UseFormReturn<ReceiveInput, unknown, ReceiveOutput>

export function ReceiveFields({ form }: { form: ReceiveForm }) {
  const client = useClient()
  const { register, control, watch, formState } = form
  const fabricId = watch('fabric_id')
  const pickFabric = usePickFabric(form)
  const fabric = useQuery({
    queryKey: ['fabrics', 'chosen', fabricId],
    queryFn: () => getFabric(client, fabricId),
    enabled: fabricId !== '',
  })
  const chosen = fabricId ? fabric.data : null

  return (
    <>
      <FabricPicker
        label={texts.fabric}
        chosen={chosen ? fabricName(chosen) : null}
        error={formState.errors.fabric_id?.message}
        onPick={pickFabric}
      />
      {chosen ? (
        <>
          {chosen.unit === 'yard' ? (
            <SelectField label={texts.unit} choices={lengthUnits} {...register('unit')} />
          ) : null}
          <Controller
            control={control}
            name="colorways"
            render={({ field, fieldState }) => (
              <QuantitiesField
                fabricId={fabricId}
                value={field.value}
                error={fieldState.error?.message}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="unit_price"
            render={({ field, fieldState }) => (
              <MoneyField
                {...field}
                label={texts.prices[chosen.unit]}
                error={fieldState.error?.message}
              />
            )}
          />
          <PurchaseTotal
            colorways={watch('colorways')}
            unit={watch('unit') as ReceiveOutput['unit']}
            unitPrice={watch('unit_price')}
            fabricUnit={chosen.unit}
          />
        </>
      ) : (
        <Button asChild variant="link" size="inline" className="self-start">
          <Link to="/fabrics/new">{texts.newFabric}</Link>
        </Button>
      )}
      <ChoiceField
        table="suppliers"
        label={messages.purchase.supplier}
        control={control}
        name="supplier_id"
      />
      <PaymentFields form={form} />
    </>
  )
}
