import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import {
  CorrectionForm,
  CorrectRecord,
  reasonRule,
  useCorrection,
} from '@/shared/corrections/correct-record'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { useRulesForm } from '@/shared/use-rules-form'
import {
  correctOldDebt,
  type DebtCorrection,
  type OldDebtDetail,
} from './old-debt-requests'

const texts = messages.openingDebt

const correctionRules = (debt: OldDebtDetail) =>
  z.object({
    document_number: z
      .string()
      .trim()
      .min(1, texts.checkNumber)
      .max(50, messages.check.tooLong),
    amount: z
      .string()
      .refine((amount) => Number(amount) > 0, texts.checkAmount)
      .transform(Number),
    due_date: z.string().refine((day) => day >= debt.incurred_on, texts.checkDueDate),
    reason: reasonRule,
  })

export function CorrectOldDebt({ debt }: { debt: OldDebtDetail }) {
  return (
    <CorrectRecord name="correct-opening-debt" title={texts.correct}>
      {(close) => <DebtFields debt={debt} onDone={close} />}
    </CorrectRecord>
  )
}

function DebtFields({ debt, onDone }: { debt: OldDebtDetail; onDone: () => void }) {
  const client = useClient()
  const { control, register, handleSubmit, formState } = useRulesForm(
    correctionRules(debt),
    {
      document_number: debt.document_number,
      amount: String(debt.amount),
      due_date: debt.due_date,
      reason: '',
    },
  )
  const { errors } = formState
  const saving = useCorrection(
    (correction: DebtCorrection) => correctOldDebt(client, debt.id, correction),
    onDone,
  )

  return (
    <CorrectionForm
      body={texts.correctBody}
      reason={{
        label: messages.void.reason,
        error: errors.reason?.message,
        ...register('reason'),
      }}
      saving={saving}
      onSubmit={handleSubmit((correction) => saving.mutate(correction))}
    >
      <FormField
        label={texts.number}
        autoComplete="off"
        error={errors.document_number?.message}
        {...register('document_number')}
      />
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <MoneyField
            label={texts.owedAtFirst}
            error={fieldState.error?.message}
            {...field}
          />
        )}
      />
      <FormField
        label={texts.dueDate}
        type="date"
        min={debt.incurred_on}
        error={errors.due_date?.message}
        {...register('due_date')}
      />
    </CorrectionForm>
  )
}
