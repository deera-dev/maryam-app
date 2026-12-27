import type { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'

const texts = messages.pastModel

export const pastModelLabels = {
  cutter_id: messages.cutter.title,
  sequence_number: texts.number,
  main_fabric_id: messages.cutting.mainFabric,
  cut_on: messages.cutting.date,
  note: messages.purchase.noteShort,
}

export const pastModelRules = z.object({
  cutter_id: requiredChoice,
  sequence_number: z
    .string()
    .trim()
    .regex(/^0*[1-9]\d{0,4}$/, texts.checkNumber)
    .transform(Number),
  main_fabric_id: requiredChoice,
  cut_on: z
    .string()
    .refine((day) => day !== '' && day <= today(), messages.cutting.checkDate),
  note: z.string().trim().max(500, messages.check.tooLong),
})

export type PastModelInput = z.input<typeof pastModelRules>
export type PastModelOutput = z.output<typeof pastModelRules>

type PastModelFieldsProps = {
  form: UseFormReturn<PastModelInput, unknown, PastModelOutput>
}

export function PastModelFields({ form }: PastModelFieldsProps) {
  const { control, register, formState } = form
  const { errors } = formState
  return (
    <>
      <ChoiceField
        table="cutters"
        label={messages.cutter.title}
        control={control}
        name="cutter_id"
      />
      <FormField
        label={texts.number}
        hint={texts.numberHint}
        inputMode="numeric"
        autoComplete="off"
        error={errors.sequence_number?.message}
        {...register('sequence_number')}
      />
      <ChoiceField
        table="fabrics"
        label={messages.cutting.mainFabric}
        hint={texts.fabricHint}
        control={control}
        name="main_fabric_id"
      />
      <FormField
        label={messages.cutting.date}
        hint={texts.dateHint}
        type="date"
        max={today()}
        error={errors.cut_on?.message}
        {...register('cut_on')}
      />
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
