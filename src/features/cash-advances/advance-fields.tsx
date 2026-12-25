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
import { WorkerPicker } from '@/shared/workers/worker-picker'
import { getAdvance } from './advance-requests'
import { type AdvanceInput, type AdvanceOutput, needsCash } from './advance-rules'

const texts = messages.cashAdvance

type AdvanceForm = UseFormReturn<AdvanceInput, unknown, AdvanceOutput>

export function AdvanceFields({ form }: { form: AdvanceForm }) {
  const { control, register, watch, formState } = form
  const { errors } = formState
  const { brand } = useCurrentStaff()
  const [kind, handover, workerId] = watch(['kind', 'handover', 'worker_id'])

  return (
    <>
      <Controller
        control={control}
        name="worker_id"
        render={({ field, fieldState }) => (
          <WorkerPicker
            workerId={field.value}
            error={fieldState.error?.message}
            onPick={field.onChange}
          />
        )}
      />
      {workerId ? <Owed workerId={workerId} /> : null}
      {brand.is_owner ? (
        <SelectField
          label={texts.kind}
          choices={toOptions(texts.kinds)}
          {...register('kind')}
        />
      ) : (
        <SwitchField
          label={texts.kind}
          choices={toOptions({
            advance: texts.kinds.advance,
            repayment: texts.kinds.repayment,
          })}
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
      {kind === 'advance' ? (
        <SwitchField
          label={texts.handover}
          choices={toOptions(texts.handovers)}
          {...register('handover')}
        />
      ) : null}
      {needsCash({ kind, handover }) ? (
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

function Owed({ workerId }: { workerId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const advance = useQuery({
    queryKey: ['cash_advances', 'balance', brand.id, workerId],
    queryFn: () => getAdvance(client, brand.id, workerId),
  })
  return advance.data ? (
    <p className="px-5 text-muted-foreground">
      {texts.owes.replace('{amount}', formatRupiah(advance.data.balance))}
    </p>
  ) : null
}
