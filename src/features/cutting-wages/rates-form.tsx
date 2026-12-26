import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { listRateDays, saveRates } from './rate-requests'
import { canAddSpread, rateRules, readAmounts, writeAmounts } from './typed-rates'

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
        const amounts = readAmounts(watch('rates'))
        const change = (next: string[]) =>
          setValue('rates', JSON.stringify(next), {
            shouldDirty: true,
            shouldValidate: isSubmitted,
          })
        return (
          <>
            <div className="grid grid-cols-2 gap-3">
              {amounts.map((amount, place) => {
                const spreads = place + 1
                return (
                  <MoneyField
                    key={spreads}
                    label={messages.cuttingWage.spreads.replace(
                      '{amount}',
                      String(spreads),
                    )}
                    value={amount}
                    onChange={(typed) => change(amounts.with(place, typed))}
                  />
                )
              })}
            </div>
            {canAddSpread(amounts) ? (
              <Button
                variant="outline"
                className="self-start"
                onClick={() => change([...amounts, ''])}
              >
                <Plus aria-hidden className="size-5" />
                {texts.addSpread}
              </Button>
            ) : null}
            {errors.rates?.message ? (
              <p role="alert" className="text-destructive">
                {errors.rates.message}
              </p>
            ) : null}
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
