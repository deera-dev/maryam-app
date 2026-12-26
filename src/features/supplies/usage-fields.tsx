import { useMemo } from 'react'
import { Controller } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { CopyUsages } from './copy-usages'
import type { UsageDirectory } from './usage-directory'
import { readUsages, usageColumns } from './usage-rows'
import { type UsageForm, useUsageRows } from './use-usage-rows'

const texts = messages.supplyUsage

type UsageFieldsProps = { form: UsageForm; directory: UsageDirectory }

export function UsageFields({ form, directory }: UsageFieldsProps) {
  const { register, control, formState } = form
  const { value, events } = useUsageRows(form)
  const columns = useMemo(() => usageColumns(directory), [directory])

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{texts.hint}</p>
      <Controller
        control={control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.table}
            columns={columns}
            content={field.value}
            value={value}
            problems={readUsages(field.value, directory).problems}
            showsMissing={formState.isSubmitted}
            error={fieldState.error?.message}
            tools={
              <CopyUsages
                content={field.value}
                directory={directory}
                onCopy={value.write}
              />
            }
            focusRef={field.ref}
            {...events}
          />
        )}
      />
      <div className="grid w-full min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
        <FormField
          label={texts.date}
          type="date"
          max={today()}
          error={formState.errors.used_on?.message}
          {...register('used_on')}
        />
        <TextAreaField
          label={messages.purchase.note}
          error={formState.errors.note?.message}
          {...register('note')}
        />
      </div>
    </>
  )
}
