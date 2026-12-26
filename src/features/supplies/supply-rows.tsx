import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type Bought, buyColumns, type PricedBy } from './buy-rows'
import type { BoughtInput } from './buy-rules'
import { MissingSupplies } from './missing-supplies'
import { readNewSupplies } from './new-supplies'
import type { SupplyDirectory } from './supply-directory'

export type BoughtForm = UseFormReturn<BoughtInput, unknown, unknown>

type SupplyRowsProps = {
  form: BoughtForm
  supplies: SupplyDirectory
  bought: Bought
  label: string
  hint: string
  note?: string | null
  pricedBy?: PricedBy
  onChoose?: (supplyId: string) => void
}

function useSupplyRowsValue(form: BoughtForm) {
  return useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )
}

export function SupplyRows(props: SupplyRowsProps) {
  const { form, supplies, bought, label, hint, note, pricedBy, onChoose } = props
  const newSupplies = form.watch('new_supplies')
  const value = useSupplyRowsValue(form)
  const events = useMemo<RowEvents>(
    () => (onChoose ? { onChoose: (_place, _column, { id }) => onChoose(id) } : {}),
    [onChoose],
  )
  const columns = useMemo(
    () => buyColumns(supplies, readNewSupplies(newSupplies), pricedBy),
    [supplies, newSupplies, pricedBy],
  )
  const skipped =
    bought.skipped > 0 &&
    messages.entryTable.skipped.replace('{amount}', String(bought.skipped))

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
            value={value}
            problems={bought.problems}
            showsMissing={form.formState.isSubmitted}
            error={fieldState.error?.message}
            note={[skipped, note].filter(Boolean).join(' ') || null}
            focusRef={field.ref}
            {...events}
          />
        )}
      />
      <MissingSupplies form={form} bought={bought} />
    </>
  )
}

export function SuppliesTotal({ ids, total }: { ids: string[]; total: number }) {
  return (
    <>
      <span className="font-semibold">
        {messages.buySupply.count.replace('{amount}', String(new Set(ids).size))}
      </span>
      <span className="title break-words text-2xl">{formatRupiah(total)}</span>
    </>
  )
}
