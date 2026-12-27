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
import {
  correctRates,
  type RateCorrection,
  type RateOwner,
  type RateRow,
} from './rate-requests'
import { amountRules, wageLevels } from './rates-form'

const texts = messages.wageRate
const correctionRules = z.object({
  ...amountRules.shape,
  new_start: requiredChoice,
  reason: reasonRule,
})

type CorrectRatesProps = { owner: RateOwner; rate: RateRow }

export function CorrectRates({ owner, rate }: CorrectRatesProps) {
  return (
    <CorrectRecord name={`correct-rates-${rate.effective_from}`} title={texts.correct}>
      {(close) => <RateFields owner={owner} rate={rate} onDone={close} />}
    </CorrectRecord>
  )
}

function RateFields({ owner, rate, onDone }: CorrectRatesProps & { onDone: () => void }) {
  const client = useClient()
  const { control, register, handleSubmit, formState } = useRulesForm(correctionRules, {
    easy: String(rate.easy ?? ''),
    medium: String(rate.medium ?? ''),
    hard: String(rate.hard ?? ''),
    new_start: rate.effective_from,
    reason: '',
  })
  const { errors } = formState
  const saving = useCorrection(
    (correction: RateCorrection) =>
      correctRates(client, owner, rate.effective_from, correction),
    onDone,
  )

  return (
    <CorrectionForm
      body={owner.workshopId ? messages.correction.price : messages.correction.wage}
      reason={{
        label: messages.void.reason,
        error: errors.reason?.message,
        ...register('reason'),
      }}
      saving={saving}
      onSubmit={handleSubmit((correction) => saving.mutate(correction))}
    >
      {wageLevels.map((level) => (
        <Controller
          key={level}
          control={control}
          name={level}
          render={({ field, fieldState }) => (
            <MoneyField
              label={texts.levels[level]}
              error={fieldState.error?.message}
              {...field}
            />
          )}
        />
      ))}
      <FormField
        label={texts.from}
        type="date"
        error={errors.new_start?.message}
        {...register('new_start')}
      />
    </CorrectionForm>
  )
}
