import { useMemo } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { type EntryRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import type { UsageInput, UsageOutput } from './usage-rules'

export type UsageForm = UseFormReturn<UsageInput, unknown, UsageOutput>

export function keepOpenRow(rows: EntryRow[], place: number) {
  const model = rows[place]?.model
  const isSame = (row: EntryRow | undefined) => row !== undefined && row.model === model
  if (!model || rows.some((row) => isSame(row) && !row.supply)) return rows
  const last = rows.findLastIndex(isSame)
  return rows.toSpliced(last + 1, 0, { model })
}

export function useUsageRows(form: UsageForm) {
  return useMemo(() => {
    const value: EntryValue = {
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }
    const events: RowEvents = {
      onChoose: (place) =>
        value.write(writeRows(keepOpenRow(readRows(value.read()), place))),
    }
    return { value, events }
  }, [form])
}
