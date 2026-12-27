import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { today } from '@/shared/format'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SwitchField } from '@/shared/ui/switch-field'
import type { StandardCosts } from './standard-cost-requests'
import { readStandardCosts, standardCostColumns } from './standard-cost-rows'
import type { StandardCostInput, StandardCostOutput } from './standard-cost-rules'

const texts = messages.standardCost

type StandardCostFieldsProps = {
  form: UseFormReturn<StandardCostInput, unknown, StandardCostOutput>
  saved: StandardCosts
}

export function StandardCostFields({ form, saved }: StandardCostFieldsProps) {
  const { control, register, formState } = form
  const { problems, skipped } = readStandardCosts(form.watch('rows'))
  const isLater = form.watch('reach') === 'later'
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
      <Controller
        control={control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.table}
            columns={standardCostColumns}
            content={field.value}
            value={value}
            problems={problems}
            showsMissing={formState.isSubmitted}
            error={fieldState.error?.message}
            note={
              skipped > 0
                ? `${texts.quantityNote} ${texts.skipped.replace('{amount}', String(skipped))}`
                : texts.quantityNote
            }
            focusRef={field.ref}
          />
        )}
      />
      <div className="flex max-w-xl flex-col gap-4">
        <SwitchField
          label={texts.reach}
          choices={toOptions(texts.reaches)}
          {...register('reach')}
        />
        {isLater ? (
          <FormField
            label={texts.from}
            type="date"
            max={today()}
            error={formState.errors.starts_on?.message}
            {...register('starts_on')}
          />
        ) : null}
        <p>
          {isLater
            ? texts.laterNote
            : texts.allNote
                .replace('{amount}', String(saved.model_count))
                .replace('{finals}', String(saved.final_count))}
        </p>
        <p className="text-muted-foreground">{texts.ownNote}</p>
      </div>
    </>
  )
}
