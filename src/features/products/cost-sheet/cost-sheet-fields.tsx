import { ListPlus } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { isBlankRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { type CostedModels, costColumns, findMissing, readCosts } from './cost-rows'
import type { CostSheetInput, CostSheetOutput } from './cost-sheet-rules'

const texts = messages.costSheet

type CostSheetFieldsProps = {
  form: UseFormReturn<CostSheetInput, unknown, CostSheetOutput>
  models: CostedModels
}

export function CostSheetFields({ form, models }: CostSheetFieldsProps) {
  const content = form.watch('rows')
  const { problems, skipped } = readCosts(content, models)
  const columns = useMemo(() => costColumns(models), [models])
  const value = useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )
  const missing = findMissing(readRows(content), models)

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{texts.hint}</p>
      <Controller
        control={form.control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.table}
            columns={columns}
            content={field.value}
            value={value}
            problems={problems}
            showsMissing={form.formState.isSubmitted}
            error={fieldState.error?.message}
            note={skipped > 0 ? texts.skipped.replace('{amount}', String(skipped)) : null}
            focusRef={field.ref}
            tools={
              missing.length > 0 ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    value.write(
                      writeRows([
                        ...readRows(value.read()).filter((row) => !isBlankRow(row)),
                        ...missing.map(({ label }) => ({ model: label })),
                      ]),
                    )
                  }
                >
                  <ListPlus aria-hidden className="size-5" />
                  {texts.addMissing.replace('{amount}', String(missing.length))}
                </Button>
              ) : null
            }
          />
        )}
      />
    </>
  )
}
