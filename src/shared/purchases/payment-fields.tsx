import type { Control, UseFormReturn } from 'react-hook-form'
import { today } from '@/shared/format'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { useChoices } from '@/shared/records/use-choices'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import type { PurchaseInput } from './purchase-rules'

const texts = messages.purchase

type PaymentForm = UseFormReturn<PurchaseInput, unknown, unknown>

export function PaymentFields<Values extends PurchaseInput, Output>(props: {
  form: UseFormReturn<Values, unknown, Output>
}) {
  const form = props.form as unknown as PaymentForm
  const { register, watch, formState } = form
  const { errors } = formState
  const control = form.control as Control<PurchaseInput, unknown, unknown>
  const accounts = useChoices('cash_accounts')
  const hasAccounts = accounts.data?.some(({ archived_at }) => archived_at === null)

  return (
    <>
      <FormField
        label={texts.date}
        type="date"
        max={today()}
        error={errors.purchased_on?.message}
        {...register('purchased_on')}
      />
      <SelectField
        label={texts.payment}
        choices={toOptions(texts.payments)}
        {...register('payment')}
      />
      {watch('payment') === 'credit' ? (
        <FormField
          label={texts.dueDate}
          type="date"
          min={watch('purchased_on')}
          error={errors.due_date?.message}
          {...register('due_date')}
        />
      ) : (
        <ChoiceField
          table="cash_accounts"
          label={texts.cashAccount}
          {...(accounts.data && !hasAccounts ? { hint: texts.noCashAccount } : {})}
          control={control}
          name="cash_account_id"
        />
      )}
      <TextAreaField
        label={texts.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
