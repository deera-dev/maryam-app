import { type ReactNode, useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { SwitchField } from '@/shared/ui/switch-field'
import type { FabricDirectory } from './fabric-directory'
import { MissingFabrics } from './missing-fabrics'
import { priceUnitOf, receiptColumns } from './receipt-columns'
import type { Receipt } from './receipt-rows'
import type { ReceiptInput } from './receive-rules'

const texts = messages.receiveFabric
const lengthUnits = (['yard', 'meter', 'centimeter'] as const).map((value) => ({
  value,
  label: texts.units[value],
}))

export type ReceiptForm = UseFormReturn<ReceiptInput, unknown, unknown>

type ReceiptTableProps = {
  form: ReceiptForm
  fabrics: FabricDirectory
  receipt: Receipt
  rows: { value: EntryValue; events: RowEvents }
  label: string
  hint: string
  note?: string | null
  asksSupplier?: boolean
  beforeSettings?: ReactNode
  children: ReactNode
}

export function ReceiptTable(props: ReceiptTableProps) {
  const { form, fabrics, receipt, rows, label, hint, note, asksSupplier = false } = props
  const priceUnit = priceUnitOf(receipt.units)
  const columns = useMemo(() => receiptColumns(fabrics, priceUnit), [fabrics, priceUnit])
  const skipped =
    receipt.skipped > 0 &&
    messages.entryTable.skipped.replace('{amount}', String(receipt.skipped))

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{hint}</p>
      <Controller
        control={form.control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={label}
            columns={columns}
            content={field.value}
            value={rows.value}
            problems={receipt.problems}
            showsMissing={form.formState.isSubmitted}
            error={fieldState.error?.message}
            note={[skipped, note].filter(Boolean).join(' ') || null}
            focusRef={field.ref}
            {...rows.events}
          />
        )}
      />
      <MissingFabrics form={form} receipt={receipt} asksSupplier={asksSupplier} />
      {props.beforeSettings}
      <div className="grid w-full min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
        <SwitchField
          label={texts.unit}
          choices={lengthUnits}
          {...form.register('unit')}
        />
        {props.children}
      </div>
    </>
  )
}
