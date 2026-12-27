import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import {
  CorrectionForm,
  CorrectRecord,
  reasonRule,
  useCorrection,
} from '@/shared/corrections/correct-record'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { correctFinishingRate, type FinishingRate } from './rate-requests'

const texts = messages.wageRate
const highest = 10_000_000

const correctionRules = (mayFollowBase: boolean) =>
  z.object({
    amount: z
      .string()
      .refine(
        (typed) =>
          (typed === '' && mayFollowBase) ||
          (Number(typed) > 0 && Number(typed) <= highest),
        texts.checkAmount,
      )
      .transform((typed) => (typed === '' ? null : Number(typed))),
    new_start: requiredChoice,
    reason: reasonRule,
  })

export function CorrectFinishingRate({ rate }: { rate: FinishingRate }) {
  return (
    <CorrectRecord name={`correct-rate-${rate.id}`} title={texts.correct}>
      {(close) => <RateFields rate={rate} onDone={close} />}
    </CorrectRecord>
  )
}

function RateFields({ rate, onDone }: { rate: FinishingRate; onDone: () => void }) {
  const client = useClient()
  const isForModel = rate.product_model_id !== null
  const { control, register, handleSubmit, formState } = useRulesForm(
    correctionRules(isForModel),
    { amount: String(rate.amount ?? ''), new_start: rate.effective_from, reason: '' },
  )
  const { errors } = formState
  const saving = useCorrection(
    (correction: Parameters<typeof correctFinishingRate>[2]) =>
      correctFinishingRate(client, rate.id, correction),
    onDone,
  )

  return (
    <CorrectionForm
      body={messages.correction.wage}
      reason={{
        label: messages.void.reason,
        error: errors.reason?.message,
        ...register('reason'),
      }}
      saving={saving}
      onSubmit={handleSubmit((correction) => saving.mutate(correction))}
    >
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <MoneyField
            label={`${rate.task_name}, ${rate.model_code ?? messages.finishingRate.scopes.base}`}
            hint={isForModel ? messages.finishingRate.emptyFollows : undefined}
            error={fieldState.error?.message}
            {...field}
          />
        )}
      />
      <FormField
        label={texts.from}
        type="date"
        error={errors.new_start?.message}
        {...register('new_start')}
      />
    </CorrectionForm>
  )
}
