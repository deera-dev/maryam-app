import { ListPlus } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { isBlankRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { cutFabricColumns } from './cut-fabric-columns'
import { readCutFabrics } from './cut-fabric-rows'
import type { CutFabricInput, CutFabricOutput } from './cut-fabric-rules'
import {
  addCuts,
  type CutFabricContext,
  findUnlisted,
  rowsOfCut,
} from './unfilled-models'

const texts = messages.cutFabric

type CutFabricFieldsProps = {
  form: UseFormReturn<CutFabricInput, unknown, CutFabricOutput>
  context: CutFabricContext
}

export function CutFabricFields({ form, context }: CutFabricFieldsProps) {
  const content = form.watch('rows')
  const { problems, skipped, forgotten } = readCutFabrics(content, context)
  const columns = useMemo(() => cutFabricColumns(context), [context])
  const value = useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )
  const events = useMemo<RowEvents>(
    () => ({
      onChoose(place, column, choice) {
        const cut =
          column === 'model' && context.models.choices.find(({ id }) => id === choice.id)
        const rows = readRows(value.read())
        if (!cut || rows[place]?.fabric) return
        const isListed = rows.some(
          (row, other) => other !== place && row.model === cut.label,
        )
        const added = rowsOfCut(cut, context)
        rows.splice(
          place,
          1,
          ...(isListed ? added.slice(0, 1).map((row) => ({ ...row, color: '' })) : added),
        )
        value.write(writeRows(rows))
      },
    }),
    [value, context],
  )
  const hasHandedOver = context.models.choices.some(
    ({ is_handed_over }) => is_handed_over,
  )
  const unlisted = findUnlisted(readRows(content), context)
  const notes = [
    ...forgotten.map(({ code, fabric }) =>
      texts.forgotten.replace('{code}', code).replace('{fabric}', fabric),
    ),
    skipped > 0 && texts.skipped.replace('{amount}', String(skipped)),
  ].filter(Boolean)

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{texts.hint}</p>
      <p className="max-w-xl font-semibold">{texts.beforeHandover}</p>
      {hasHandedOver ? <p className="max-w-xl">{texts.handedOverHint}</p> : null}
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
            note={notes.join(' ') || null}
            focusRef={field.ref}
            {...events}
            tools={
              unlisted.length > 0 ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    const typed = readRows(value.read()).filter((row) => !isBlankRow(row))
                    value.write(writeRows(addCuts(typed, unlisted, context)))
                  }}
                >
                  <ListPlus aria-hidden className="size-5" />
                  {texts.addWaiting.replace('{amount}', String(unlisted.length))}
                </Button>
              ) : null
            }
          />
        )}
      />
    </>
  )
}
