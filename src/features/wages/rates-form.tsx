import { useQueryClient } from '@tanstack/react-query'
import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { listRates, type RateOwner, saveRates } from './rate-requests'

const texts = messages.wageRate
export const wageLevels = ['easy', 'medium', 'hard'] as const

const highest = 10_000_000
const amountRule = z
  .string()
  .refine((typed) => Number(typed) > 0 && Number(typed) <= highest, texts.checkAmount)
  .transform(Number)

export const amountRules = z.object({
  easy: amountRule,
  medium: amountRule,
  hard: amountRule,
})

const rateRules = amountRules.extend({
  effective_from: z.string().refine((day) => day >= today(), texts.checkDay),
})

export function RatesForm({ owner }: { owner: RateOwner }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brandId, workshopId } = owner

  async function load(): Promise<z.input<typeof rateRules>> {
    const rates = await listRates(client, owner)
    const current = rates.find(({ status }) => status === 'current')
    return {
      easy: String(current?.easy ?? ''),
      medium: String(current?.medium ?? ''),
      hard: String(current?.hard ?? ''),
      effective_from: today(),
    }
  }

  return (
    <DraftForm
      target={{
        brandId,
        formName: workshopId ? 'workshop_rates' : 'wage_rates',
        recordId: workshopId ?? brandId,
      }}
      rules={rateRules}
      labels={{ ...texts.levels, effective_from: texts.from }}
      load={load}
      save={(values, draft) => saveRates(client, owner, values, draft)}
      onSaved={() => refreshRecords(queryClient)}
    >
      {({ control, register, formState: { errors } }) => (
        <>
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
            hint={texts.fromHint}
            type="date"
            min={today()}
            error={errors.effective_from?.message}
            {...register('effective_from')}
          />
        </>
      )}
    </DraftForm>
  )
}
