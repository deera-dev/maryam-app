import { ListPlus } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useCurrentStaff } from '@/shared/current-staff'
import { isBlankRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { type KnownWorkers, sheetColumns } from './sheet-columns'
import { findWithoutAccount, readWorkers } from './sheet-rows'
import type { WorkerSheetInput, WorkerSheetOutput } from './worker-sheet-rules'

const texts = messages.workerSheet

type WorkerSheetFieldsProps = {
  form: UseFormReturn<WorkerSheetInput, unknown, WorkerSheetOutput>
  workers: KnownWorkers
}

export function WorkerSheetFields({ form, workers }: WorkerSheetFieldsProps) {
  const { brand } = useCurrentStaff()
  const isOwner = brand.is_owner
  const content = form.watch('rows')
  const { problems, skipped } = readWorkers(content, workers)
  const columns = useMemo(() => sheetColumns(workers, isOwner), [workers, isOwner])
  const value = useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )
  const missing = findWithoutAccount(readRows(content), workers)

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
                        ...missing.map(({ label }) => ({ code: label })),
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
