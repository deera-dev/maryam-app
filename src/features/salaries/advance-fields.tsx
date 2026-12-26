import { useQuery } from '@tanstack/react-query'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah, today } from '@/shared/format'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { type AdvanceInput, type AdvanceOutput, movesCash } from './advance-rules'
import { getStaffSalary } from './salary-requests'
import { StaffPicker } from './staff-picker'

const texts = messages.cashAdvance
const { advance, repayment } = texts.kinds

type AdvanceForm = UseFormReturn<AdvanceInput, unknown, AdvanceOutput>

export function AdvanceFields({ form }: { form: AdvanceForm }) {
  const { control, register, watch, formState } = form
  const { errors } = formState
  const { brand } = useCurrentStaff()
  const [kind, staffId] = watch(['kind', 'staff_id'])

  return (
    <>
      <Controller
        control={control}
        name="staff_id"
        render={({ field, fieldState }) => (
          <StaffPicker
            staffId={field.value}
            error={fieldState.error?.message}
            onPick={field.onChange}
          />
        )}
      />
      {staffId ? <Owed staffId={staffId} /> : null}
      {brand.is_owner ? (
        <SelectField
          label={texts.kind}
          choices={toOptions(texts.kinds)}
          {...register('kind')}
        />
      ) : (
        <SwitchField
          label={texts.kind}
          choices={toOptions({ advance, repayment })}
          {...register('kind')}
        />
      )}
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <MoneyField label={texts.amount} error={fieldState.error?.message} {...field} />
        )}
      />
      {movesCash(kind) ? (
        <ChoiceField
          table="cash_accounts"
          label={kind === 'repayment' ? texts.cashInto : messages.purchase.cashAccount}
          control={control}
          name="cash_account_id"
        />
      ) : null}
      <FormField
        label={texts.day}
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

function Owed({ staffId }: { staffId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const person = useQuery({
    queryKey: ['salaries', 'person', brand.id, staffId],
    queryFn: () => getStaffSalary(client, brand.id, staffId),
  })
  return person.data ? (
    <p className="px-5 text-muted-foreground">
      {texts.owes.replace('{amount}', formatRupiah(person.data.balance))}
    </p>
  ) : null
}
