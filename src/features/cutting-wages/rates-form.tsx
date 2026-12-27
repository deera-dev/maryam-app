import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { FormField } from '@/shared/ui/form-field'
import { listRateDays, saveRates } from './rate-requests'
import { SpreadAmounts } from './spread-amounts'
import { rateRules, writeAmounts } from './typed-rates'

const texts = messages.cuttingRate

export function RatesForm() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  async function load() {
    const days = await listRateDays(client, brand.id)
    const current = days.find(({ status }) => status === 'current') ?? days[0]
    return { rates: writeAmounts(current?.rates ?? []), effective_from: today() }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cutting_rates', recordId: brand.id }}
      rules={rateRules}
      labels={{ rates: texts.title, effective_from: messages.wageRate.from }}
      load={load}
      save={(values, draft) => saveRates(client, brand.id, values, draft)}
      onSaved={() => refreshRecords(queryClient)}
    >
      {({ watch, setValue, register, formState: { errors, isSubmitted } }) => {
        return (
          <>
            <SpreadAmounts
              typed={watch('rates')}
              error={errors.rates?.message}
              onChange={(rates) =>
                setValue('rates', rates, {
                  shouldDirty: true,
                  shouldValidate: isSubmitted,
                })
              }
            />
            <FormField
              label={messages.wageRate.from}
              hint={texts.fromHint}
              type="date"
              error={errors.effective_from?.message}
              {...register('effective_from')}
            />
          </>
        )
      }}
    </DraftForm>
  )
}
