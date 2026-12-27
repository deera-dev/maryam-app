import { useQueryClient } from '@tanstack/react-query'
import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { levelChoices } from './level-choices'
import {
  getModelToSew,
  type ModelToSew,
  saveModelWage,
  type WageLevel,
} from './model-requests'

const texts = messages.modelWage
const highest = 10_000_000

const wageRules = z.object({
  level: requiredChoice.transform((level) => level as WageLevel),
  own_wage: z
    .string()
    .refine((typed) => Number(typed) <= highest, messages.wageRate.checkAmount)
    .transform((typed) => (typed === '' ? null : Number(typed))),
  corrects_paid: z.string().transform(Boolean),
})

export function ModelWageForm({ model }: { model: ModelToSew }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'model_wage', recordId: model.id }}
      rules={wageRules}
      labels={{
        level: messages.wageRate.level,
        own_wage: texts.own,
        corrects_paid: texts.correctsPaid,
      }}
      load={async () => {
        const latest = (await getModelToSew(client, model.id)) ?? model
        return {
          level: latest.wage_level ?? '',
          own_wage: String(latest.own_wage ?? ''),
          corrects_paid: '',
        }
      }}
      save={(values, draft) => saveModelWage(client, model.id, values, draft)}
      onSaved={() => refreshRecords(queryClient)}
    >
      {({ control, register, watch, setValue, formState: { errors } }) => (
        <>
          <SelectField
            label={messages.wageRate.level}
            choices={levelChoices}
            error={errors.level?.message}
            {...register('level')}
          />
          <Controller
            control={control}
            name="own_wage"
            render={({ field, fieldState }) => (
              <MoneyField
                label={texts.own}
                hint={texts.ownHint}
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />
          <label className="flex min-h-13 cursor-pointer items-center justify-between gap-4">
            <span className="flex min-w-0 flex-col">
              <span className="font-semibold">{texts.correctsPaid}</span>
              <span className="text-muted-foreground">{texts.correctsPaidHint}</span>
            </span>
            <input
              type="checkbox"
              className="toggle outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
              checked={watch('corrects_paid') !== ''}
              onChange={({ target }) =>
                setValue('corrects_paid', target.checked ? 'yes' : '', {
                  shouldDirty: true,
                })
              }
            />
          </label>
        </>
      )}
    </DraftForm>
  )
}
