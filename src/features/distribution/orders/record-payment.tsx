import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { formatRupiah, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { Sheet } from '@/shared/ui/sheet'
import { recordPayment, recordRefund } from './order-money'
import type { Order } from './order-requests'

const texts = messages.order

export function RecordPayment({ order }: { order: Order }) {
  const title = order.paid > order.total_price ? texts.giveBack : texts.recordPayment
  return (
    <Sheet
      name="record-payment"
      title={title}
      trigger={
        <Button variant="outline" className="self-start">
          {title}
        </Button>
      }
    >
      {(close) => <PaymentForm order={order} onPaid={close} />}
    </Sheet>
  )
}

function PaymentForm({ order, onPaid }: { order: Order; onPaid: () => void }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const isRefund = order.paid > order.total_price
  const left = Math.abs(order.total_price - order.paid)
  const accounts = useChoices('cash_accounts')
  const choices = inUse(accounts.data)
  const { likelyChoice, keepChoice } = useLastChoice('order-account')
  const [paymentId] = useState(() => crypto.randomUUID())
  const [amount, setAmount] = useState(String(left))
  const [chosen, setChosen] = useState('')
  const [day, setDay] = useState(today())
  const [isChecked, setChecked] = useState(false)
  const account = chosen || likelyChoice(choices)
  const wrong = {
    amount: Number(amount) > 0 && Number(amount) <= left ? undefined : texts.checkAmount,
    account: account ? undefined : messages.check.choose,
    day: day && day <= today() ? undefined : messages.error.dayToCome,
  }
  const shown = isChecked
    ? wrong
    : { amount: undefined, account: undefined, day: undefined }
  const paying = useMutation({
    mutationFn: () => {
      const payment = {
        payment_id: paymentId,
        sales_order_id: order.id,
        cash_account_id: account,
        paid_on: day,
      }
      return isRefund
        ? recordRefund(client, payment)
        : recordPayment(client, { ...payment, amount: Number(amount) })
    },
    onSuccess: () => {
      keepChoice(account)
      onPaid()
      toast(messages.form.saved)
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        setChecked(true)
        if (!Object.values(wrong).some(Boolean)) paying.mutate()
      }}
    >
      {isRefund ? (
        <p>{texts.giveBackBody.replace('{amount}', formatRupiah(left))}</p>
      ) : (
        <MoneyField
          label={texts.amount}
          hint={texts.left.replace('{amount}', formatRupiah(left))}
          error={shown.amount}
          value={amount}
          onChange={setAmount}
        />
      )}
      <SelectField
        label={isRefund ? messages.orderReturn.refundFrom : texts.paidInto}
        hint={
          accounts.data && choices.length === 0
            ? messages.purchase.noCashAccount
            : undefined
        }
        error={shown.account}
        choices={[{ value: '', label: messages.form.choose }, ...choices]}
        value={account}
        onChange={({ target }) => setChosen(target.value)}
      />
      <FormField
        label={isRefund ? texts.givenBackOn : texts.paidOn}
        type="date"
        max={today()}
        error={shown.day}
        value={day}
        onChange={({ target }) => setDay(target.value)}
      />
      <FormError error={paying.error} />
      <Button type="submit" pending={paying.isPending}>
        {messages.form.save}
      </Button>
    </form>
  )
}
