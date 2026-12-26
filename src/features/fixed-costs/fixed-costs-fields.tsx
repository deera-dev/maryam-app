import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import type { Directory } from '@/shared/entry-table/directory'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { AddedCosts } from './added-costs'
import { fixedCostColumns, readFixedCosts, yearKey } from './fixed-cost-rows'
import {
  type FixedCostInput,
  type FixedCostOutput,
  roundingSteps,
} from './fixed-cost-rules'
import { useCostPreview } from './use-cost-preview'

const texts = messages.fixedCost

type FixedCostsFieldsProps = {
  form: UseFormReturn<FixedCostInput, unknown, FixedCostOutput>
  places: Directory
}

export function FixedCostsFields({ form, places }: FixedCostsFieldsProps) {
  const { register, formState } = form
  const typed = form.watch()
  const { problems } = readFixedCosts(typed.rows, places)
  const { lines, result } = useCostPreview(typed, places)
  const columns = useMemo(() => {
    const amounts = new Map(
      lines.map((line, index) => [
        yearKey(line.yearly_total, line.yearly_pieces),
        result?.amounts[index],
      ]),
    )
    return fixedCostColumns(places, (key) => {
      const amount = amounts.get(key)
      return typeof amount === 'number' ? formatNumber(amount) : undefined
    })
  }, [places, lines, result])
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
      <div className="flex max-w-xl flex-col gap-5">
        <FormField
          label={texts.from}
          hint={texts.fromHint}
          type="date"
          error={formState.errors.starts_on?.message}
          {...register('starts_on')}
        />
        <SwitchField
          label={texts.rounding}
          choices={roundingSteps.map((step) => ({
            value: step,
            label: texts.roundings[step],
          }))}
          {...register('rounding')}
        />
        <p className="text-muted-foreground">{texts.hint}</p>
      </div>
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
            showsMissing={formState.isSubmitted}
            error={fieldState.error?.message}
            note={texts.placeNote}
            focusRef={field.ref}
          />
        )}
      />
      {result ? <AddedCosts form={form} result={result} /> : null}
    </>
  )
}
