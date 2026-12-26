import { Controller, type UseFormReturn } from 'react-hook-form'
import { formatRupiah, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { AccountField } from './account-field'
import type { TransferInput, TransferOutput } from './entry-rules'
import { useBalances } from './use-balances'

const texts = messages.cashTransfer

type TransferForm = UseFormReturn<TransferInput, unknown, TransferOutput>

export function TransferFields({ form }: { form: TransferForm }) {
  const { control, register, formState } = form
  const { errors } = formState
  return (
    <>
      <Controller
        control={control}
        name="from_account_id"
        render={({ field, fieldState }) => (
          <AccountField label={texts.from} error={fieldState.error?.message} {...field} />
        )}
      />
      <Controller
        control={control}
        name="to_account_id"
        render={({ field, fieldState }) => (
          <AccountField label={texts.to} error={fieldState.error?.message} {...field} />
        )}
      />
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <MoneyField
            label={messages.cash.amount}
            error={fieldState.error?.message}
            {...field}
          />
        )}
      />
      <Controller
        control={control}
        name="fee"
        render={({ field }) => (
          <MoneyField label={texts.fee} hint={texts.feeHint} {...field} />
        )}
      />
      <BalancesAfter form={form} />
      <FormField
        label={messages.cash.day}
        type="date"
        max={today()}
        error={errors.occurred_on?.message}
        {...register('occurred_on')}
      />
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}

function BalancesAfter({ form }: { form: TransferForm }) {
  const balances = useBalances()
  const [from, to, typedAmount, typedFee] = form.watch([
    'from_account_id',
    'to_account_id',
    'amount',
    'fee',
  ])
  const amount = Number(typedAmount)
  if (!amount || from === to) return null
  const changes = [
    { id: from, change: -amount - Number(typedFee) },
    { id: to, change: amount },
  ]
  const lines = changes.flatMap(({ id, change }) => {
    const account = balances.data?.find((row) => row.cash_account_id === id)
    return account
      ? texts.left
          .replace('{account}', account.name)
          .replace('{amount}', formatRupiah(account.closing + change))
      : []
  })
  return lines.length > 0 ? (
    <p role="status" className="px-5 text-muted-foreground">
      {lines.join(' · ')}
    </p>
  ) : null
}
