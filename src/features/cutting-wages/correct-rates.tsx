import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import {
  CorrectionForm,
  CorrectRecord,
  reasonRule,
  useCorrection,
} from '@/shared/corrections/correct-record'
import { useCurrentStaff } from '@/shared/current-staff'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { correctRates, type RateDay } from './rate-requests'
import { SpreadAmounts } from './spread-amounts'
import { typedRatesRule, writeAmounts } from './typed-rates'

const texts = messages.wageRate
const correctionRules = z.object({
  rates: typedRatesRule,
  new_start: requiredChoice,
  reason: reasonRule,
})

export function CorrectRates({ day }: { day: RateDay }) {
  return (
    <CorrectRecord name={`correct-rates-${day.effective_from}`} title={texts.correct}>
      {(close) => <RateFields day={day} onDone={close} />}
    </CorrectRecord>
  )
}

function RateFields({ day, onDone }: { day: RateDay; onDone: () => void }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { watch, setValue, register, handleSubmit, formState } = useRulesForm(
    correctionRules,
    { rates: writeAmounts(day.rates), new_start: day.effective_from, reason: '' },
  )
  const { errors, isSubmitted } = formState
  const saving = useCorrection(
    (correction: Parameters<typeof correctRates>[3]) =>
      correctRates(client, brand.id, day.effective_from, correction),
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
      <SpreadAmounts
        typed={watch('rates')}
        error={errors.rates?.message}
        onChange={(rates) => setValue('rates', rates, { shouldValidate: isSubmitted })}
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
