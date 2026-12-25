import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import { messages } from '@/shared/messages'
import { PaymentFields } from '@/shared/purchases/payment-fields'
import { ChoiceField } from '@/shared/records/choice-field'
import { SwitchField } from '@/shared/ui/switch-field'
import type { FabricDirectory } from './fabric-directory'
import { MissingFabrics } from './missing-fabrics'
import { priceUnitOf, receiptColumns } from './receipt-columns'
import { type ReceiveInput, type ReceiveOutput, readTypedReceipt } from './receive-rules'
import { useReceiptRows } from './use-receipt-rows'

const texts = messages.receiveFabric
const lengthUnits = (['yard', 'meter', 'centimeter'] as const).map((value) => ({
  value,
  label: texts.units[value],
}))

export type ReceiveForm = UseFormReturn<ReceiveInput, unknown, ReceiveOutput>
type ReceiveFieldsProps = { form: ReceiveForm; fabrics: FabricDirectory }

export function ReceiveFields({ form, fabrics }: ReceiveFieldsProps) {
  const { register, control, formState } = form
  const receipt = readTypedReceipt(form.watch(), fabrics)
  const { value, events } = useReceiptRows(form, fabrics)
  const priceUnit = priceUnitOf(receipt.units)
  const columns = useMemo(() => receiptColumns(fabrics, priceUnit), [fabrics, priceUnit])

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{texts.hint}</p>
      <Controller
        control={control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.table}
            columns={columns}
            content={field.value}
            value={value}
            problems={receipt.problems}
            showsMissing={formState.isSubmitted}
            error={fieldState.error?.message}
            note={
              receipt.skipped > 0
                ? messages.entryTable.skipped.replace('{amount}', String(receipt.skipped))
                : null
            }
            focusRef={field.ref}
            {...events}
          />
        )}
      />
      <MissingFabrics form={form} receipt={receipt} />
      <div className="grid w-full min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
        <SwitchField label={texts.unit} choices={lengthUnits} {...register('unit')} />
        <ChoiceField
          table="suppliers"
          label={messages.purchase.supplier}
          control={control}
          name="supplier_id"
        />
        <PaymentFields form={form} />
      </div>
    </>
  )
}
