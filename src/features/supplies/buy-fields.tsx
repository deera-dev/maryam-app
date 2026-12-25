import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PaymentFields } from '@/shared/purchases/payment-fields'
import { ChoiceField } from '@/shared/records/choice-field'
import { buyColumns } from './buy-rows'
import { type BuyInput, type BuyOutput, readTypedBought } from './buy-rules'
import { MissingSupplies } from './missing-supplies'
import { readNewSupplies } from './new-supplies'
import type { SupplyDirectory } from './supply-directory'
import { useBuyRows } from './use-buy-rows'

const texts = messages.buySupply

export type BuyForm = UseFormReturn<BuyInput, unknown, BuyOutput>
type BuyFieldsProps = { form: BuyForm; supplies: SupplyDirectory }

export function BuyFields({ form, supplies }: BuyFieldsProps) {
  const { control, formState } = form
  const bought = readTypedBought(form.watch(), supplies)
  const { value, events } = useBuyRows(form)
  const newSupplies = form.watch('new_supplies')
  const columns = useMemo(
    () => buyColumns(supplies, readNewSupplies(newSupplies)),
    [supplies, newSupplies],
  )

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
            problems={bought.problems}
            showsMissing={formState.isSubmitted}
            error={fieldState.error?.message}
            note={
              bought.skipped > 0
                ? messages.entryTable.skipped.replace('{amount}', String(bought.skipped))
                : null
            }
            focusRef={field.ref}
            {...events}
          />
        )}
      />
      <MissingSupplies form={form} bought={bought} />
      <div className="grid w-full min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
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

export function BoughtTotal({ form, supplies }: BuyFieldsProps) {
  const { lines } = readTypedBought(form.watch(), supplies)
  const total = lines.reduce((sum, { total_price }) => sum + total_price, 0)
  const count = new Set(lines.map(({ supply_id }) => supply_id)).size
  return (
    <>
      <span className="font-semibold">
        {texts.count.replace('{amount}', String(count))}
      </span>
      <span className="title break-words text-2xl">{formatRupiah(total)}</span>
    </>
  )
}
