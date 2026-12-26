import { Controller } from 'react-hook-form'
import { holdsRole, managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { cuttingWageReaders, useCuttingRates } from '@/shared/cutting-rates'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { countedPieces } from './cutting-rules'
import type { CuttingForm } from './use-cutting-preview'

const texts = messages.cuttingWage

export function SpreadsField({ form }: { form: CuttingForm }) {
  const { brand } = useCurrentStaff()
  const { register, control, watch, formState } = form
  const hint = useWageHint(form)
  return (
    <>
      <FormField
        label={texts.field}
        hint={hint}
        inputMode="numeric"
        autoComplete="off"
        error={formState.errors.spreads?.message}
        {...register('spreads')}
      />
      {managesBrand(brand) && watch('spreads').trim() ? (
        <Controller
          control={control}
          name="own_rate"
          render={({ field, fieldState }) => (
            <MoneyField
              label={texts.ownRate}
              hint={texts.ownRateHint}
              error={fieldState.error?.message}
              {...field}
            />
          )}
        />
      ) : null}
    </>
  )
}

function useWageHint(form: CuttingForm) {
  const { brand } = useCurrentStaff()
  const rates = useCuttingRates(form.watch('cut_on'))
  const typed = form.watch('spreads').trim()
  const own = Number(form.watch('own_rate'))
  const pieces = countedPieces(form.watch('results'))

  if (!typed) return texts.fieldHint
  if (!rates.data || !holdsRole(brand, cuttingWageReaders)) return undefined
  const rate = own || rates.data.find(({ spreads }) => spreads === Number(typed))?.amount
  if (!rate) return texts.noRate.replace('{amount}', typed)
  return texts.wageIs
    .replace('{rate}', formatRupiah(rate))
    .replace('{pieces}', formatPieces(pieces))
    .replace('{total}', formatRupiah(rate * pieces))
}
