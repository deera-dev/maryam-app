import { Link } from '@tanstack/react-router'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { today } from '@/shared/format'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { useAddedRecord } from '@/shared/records/added-record'
import { inUse } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { AccountField } from './account-field'
import { useCategories } from './category-requests'
import type { EntryInput, EntryOutput } from './entry-rules'

const texts = messages.cashEntry

type EntryForm = UseFormReturn<EntryInput, unknown, EntryOutput>

export function EntryFields({ form }: { form: EntryForm }) {
  const { control, register, watch, setValue, formState } = form
  const { errors } = formState
  const isOut = watch('kind') === 'money_out'
  const kindField = register('kind')

  return (
    <>
      <SwitchField
        label={texts.kind}
        choices={toOptions(texts.kinds)}
        {...kindField}
        onChange={(event) => {
          setValue('cash_category_id', '')
          return kindField.onChange(event)
        }}
      />
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <MoneyField
            label={messages.cash.amount}
            error={fieldState.error?.message}
            {...field}
          />
        )}
      />
      <CategoryField form={form} />
      <Controller
        control={control}
        name="cash_account_id"
        render={({ field, fieldState }) => (
          <AccountField
            label={isOut ? texts.from : texts.into}
            error={fieldState.error?.message}
            {...field}
          />
        )}
      />
      <FormField
        label={messages.cash.day}
        type="date"
        max={today()}
        error={errors.occurred_on?.message}
        {...register('occurred_on')}
      />
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}

function CategoryField({ form }: { form: EntryForm }) {
  const kind = form.watch('kind')
  const categories = useCategories()
  useAddedRecord(kind, (id) =>
    form.setValue('cash_category_id', id, { shouldDirty: true }),
  )
  return (
    <div className="flex flex-col gap-2">
      <Controller
        control={form.control}
        name="cash_category_id"
        render={({ field, fieldState }) => (
          <SelectField
            label={kind === 'money_out' ? texts.category : texts.source}
            error={fieldState.error?.message}
            choices={[
              { value: '', label: messages.form.choose },
              ...inUse(
                categories.data?.filter(
                  (category) => category.kind === kind && !category.is_automatic,
                ),
                field.value,
              ),
            ]}
            {...field}
          />
        )}
      />
      <Button asChild variant="link" size="inline" className="self-start">
        <Link to="/finance/categories/new" state={{ comesBack: true }}>
          {messages.cashCategory.add}
        </Link>
      </Button>
    </div>
  )
}
