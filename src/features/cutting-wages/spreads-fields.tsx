import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { type CutDirectory, readSpreads, spreadColumns } from './spread-rows'
import type { SpreadInput, SpreadOutput } from './spread-rules'

const texts = messages.cuttingWage

type SpreadsFieldsProps = {
  form: UseFormReturn<SpreadInput, unknown, SpreadOutput>
  directory: CutDirectory
}

export function SpreadsFields({ form, directory }: SpreadsFieldsProps) {
  const columns = useMemo(() => spreadColumns(directory), [directory])
  const { problems } = readSpreads(form.watch('rows'), directory)
  const value = useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{texts.fillHint}</p>
      <Controller
        control={form.control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.fill}
            columns={columns}
            content={field.value}
            value={value}
            problems={problems}
            showsMissing={form.formState.isSubmitted}
            error={fieldState.error?.message}
            note={null}
            focusRef={field.ref}
          />
        )}
      />
    </>
  )
}
