import type { UseFormReturn } from 'react-hook-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import {
  type OpeningInput,
  type OpeningOutput,
  readBalances,
  writeBalances,
} from './opening-rules'
import { useBalances } from './use-balances'

const texts = messages.openingBalance

type OpeningForm = UseFormReturn<OpeningInput, unknown, OpeningOutput>

export function OpeningFields({ form }: { form: OpeningForm }) {
  const { register, setValue, watch, formState } = form
  const { errors, isSubmitted } = formState
  const accounts = useBalances()
  const typed = readBalances(watch('balances'))
  const inUse = accounts.data?.filter(({ archived_at }) => !archived_at) ?? []
  const open = inUse.filter(({ has_opening_balance }) => !has_opening_balance)
  const done = inUse.filter(({ has_opening_balance }) => has_opening_balance)

  if (accounts.data && inUse.length === 0) return <p>{messages.cash.noAccounts}</p>
  if (accounts.data && open.length === 0) return <p>{texts.done}</p>
  return (
    <>
      <p>{texts.about}</p>
      <FormField
        label={texts.day}
        type="date"
        max={today()}
        error={errors.occurred_on?.message}
        {...register('occurred_on')}
      />
      {open.map(({ cash_account_id: id, name }) => (
        <MoneyField
          key={id}
          label={name}
          value={typed[id] ?? ''}
          onChange={(amount) =>
            setValue('balances', writeBalances({ ...typed, [id]: amount }), {
              shouldDirty: true,
              shouldValidate: isSubmitted,
            })
          }
        />
      ))}
      {errors.balances ? (
        <p role="alert" className="text-destructive">
          {errors.balances.message}
        </p>
      ) : null}
      {done.length > 0 ? (
        <p className="text-muted-foreground">
          {texts.doneFor.replace('{accounts}', done.map(({ name }) => name).join(', '))}
        </p>
      ) : null}
    </>
  )
}
