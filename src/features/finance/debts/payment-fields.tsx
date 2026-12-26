import { Controller, type UseFormReturn } from 'react-hook-form'
import type { Debt } from '@/shared/debts/debt-requests'
import { formatDay, formatRupiah, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { AccountField } from '../account-field'
import { sumOf } from '../use-balances'
import { useOpenDebts, useOwedSuppliers } from './payment-requests'
import type { PaymentInput, PaymentOutput } from './payment-rules'
import { chooseDebts, preferDebt } from './payment-values'
import { splitPayment } from './split-payment'

const texts = messages.debt

type PaymentFormState = UseFormReturn<PaymentInput, unknown, PaymentOutput>
type PaymentFieldsProps = {
  form: PaymentFormState
  loadDebts: (supplierId: string) => Promise<Debt[]>
}

export function PaymentFields({ form, loadDebts }: PaymentFieldsProps) {
  const { control, register, formState, watch, setValue } = form
  const { errors, isSubmitted } = formState
  const suppliers = useOwedSuppliers()
  const debts = useOpenDebts(watch('supplier_id')).data ?? []
  const chosen = watch('debt_ids').split(',')
  const owing = (suppliers.data ?? []).map(({ id, name }) => ({ value: id, label: name }))

  function pay(chosenDebts: Debt[]) {
    const values = chooseDebts(chosenDebts)
    const options = { shouldDirty: true, shouldValidate: isSubmitted }
    setValue('debt_ids', values.debt_ids, options)
    setValue('amount', values.amount, options)
  }

  if (suppliers.data?.length === 0) return <p>{texts.empty}</p>
  return (
    <>
      <Controller
        control={control}
        name="supplier_id"
        render={({ field, fieldState }) => (
          <SelectField
            label={messages.supplier.title}
            error={fieldState.error?.message}
            choices={[{ value: '', label: messages.form.choose }, ...owing]}
            {...field}
            onChange={async (event) => {
              field.onChange(event)
              const { value } = event.target
              pay(preferDebt(await loadDebts(value)))
            }}
          />
        )}
      />
      {debts.length > 0 ? (
        <ChoiceChips
          label={texts.debts}
          options={debts.map((debt) => ({
            value: debt.id,
            label: texts.choice
              .replace('{number}', debt.document_number)
              .replace('{amount}', formatRupiah(debt.remaining))
              .replace('{date}', formatDay(debt.due_date)),
          }))}
          chosen={chosen}
          onChange={(ids) => pay(debts.filter(({ id }) => ids.includes(id)))}
        />
      ) : null}
      {errors.debt_ids ? (
        <p role="alert" className="text-destructive">
          {errors.debt_ids.message}
        </p>
      ) : null}
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <MoneyField label={texts.amount} error={fieldState.error?.message} {...field} />
        )}
      />
      <PaymentSplit
        debts={debts.filter(({ id }) => chosen.includes(id))}
        amount={Number(watch('amount'))}
      />
      <Controller
        control={control}
        name="cash_account_id"
        render={({ field, fieldState }) => (
          <AccountField
            label={messages.cashEntry.from}
            error={fieldState.error?.message}
            {...field}
          />
        )}
      />
      <FormField
        label={texts.paidOn}
        type="date"
        max={today()}
        error={errors.paid_on?.message}
        {...register('paid_on')}
      />
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}

function PaymentSplit({ debts, amount }: { debts: Debt[]; amount: number }) {
  const owed = sumOf(debts, ({ remaining }) => remaining)
  if (debts.length === 0 || !amount || amount === owed) return null
  if (amount > owed) {
    return (
      <p role="alert" className="px-5 text-destructive">
        {texts.tooMuch.replace('{amount}', formatRupiah(owed))}
      </p>
    )
  }
  const { items } = splitPayment(debts, amount)
  const lines = debts.map(({ id, document_number, remaining }) => {
    const paid = items.find(({ payable_id }) => payable_id === id)?.amount ?? 0
    const text = paid === remaining ? texts.willSettle : texts.willRemain
    return text
      .replace('{number}', document_number)
      .replace('{amount}', formatRupiah(remaining - paid))
  })
  return (
    <p role="status" className="px-5 text-muted-foreground">
      {lines.join(' · ')}
    </p>
  )
}
