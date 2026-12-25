import { CopyPlus, ListPlus } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import {
  type EntryRow,
  isBlankRow,
  readRows,
  writeRows,
} from '@/shared/entry-table/entry-rows'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import type { PriceListInput, PriceListOutput } from './price-list-rules'
import { fillLikeFirst, findUnpriced, priceColumns, readPrices } from './price-rows'
import type { PricedModels } from './priced-models'

const texts = messages.priceList

type PriceListFieldsProps = {
  form: UseFormReturn<PriceListInput, unknown, PriceListOutput>
  models: PricedModels
}

export function PriceListFields({ form, models }: PriceListFieldsProps) {
  const content = form.watch('rows')
  const { problems, skipped } = readPrices(content, models)
  const columns = useMemo(() => priceColumns(models), [models])
  const value = useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )
  const rows = readRows(content)
  const unpriced = findUnpriced(rows, models)
  const filled = writeRows(fillLikeFirst(rows, models))
  const change = (edit: (typed: EntryRow[]) => EntryRow[]) =>
    value.write(writeRows(edit(readRows(value.read()))))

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
              <>
                {unpriced.length > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      change((typed) => [
                        ...typed.filter((row) => !isBlankRow(row)),
                        ...unpriced.map(({ label }) => ({ model: label })),
                      ])
                    }
                  >
                    <ListPlus aria-hidden className="size-5" />
                    {texts.addMissing.replace('{amount}', String(unpriced.length))}
                  </Button>
                ) : null}
                {filled !== writeRows(rows) ? (
                  <Button
                    variant="outline"
                    onClick={() => change((typed) => fillLikeFirst(typed, models))}
                  >
                    <CopyPlus aria-hidden className="size-5" />
                    {texts.fillRest}
                  </Button>
                ) : null}
              </>
            }
          />
        )}
      />
    </>
  )
}
