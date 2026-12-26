import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { formatNumber, formatRupiah, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { Sheet } from '@/shared/ui/sheet'
import { BroughtNote } from './brought-note'
import { payWages } from './payroll-requests'
import { splitTransfers } from './split-transfers'

const texts = messages.payroll

type Unpaid = { wage_payment_id: string | null; transfer_amount: number }

export function PayWages({ lines }: { lines: Unpaid[] }) {
  const title =
    lines.length > 1
      ? texts.payAll.replace('{people}', formatNumber(lines.length))
      : isOnlyBrought(lines)
        ? texts.bring
        : texts.pay
  return (
    <Sheet
      name="pay-wages"
      title={title}
      trigger={<Button className="sm:self-start">{title}</Button>}
    >
      {(close) => <PayForm lines={lines} onPaid={close} />}
    </Sheet>
  )
}

function isOnlyBrought(lines: Unpaid[]) {
  return lines.every(({ transfer_amount: amount }) => amount < 0)
}

function PayForm({ lines, onPaid }: { lines: Unpaid[]; onPaid: () => void }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const accounts = useChoices('cash_accounts')
  const choices = inUse(accounts.data)
  const [chosen, setChosen] = useState('')
  const [day, setDay] = useState(today())
  const [isChecked, setChecked] = useState(false)
  const { likelyChoice, keepChoice } = useLastChoice('wage-account')
  const account = chosen || likelyChoice(choices)
  const { paid, brought } = splitTransfers(lines)
  const isBrought = isOnlyBrought(lines)
  const isValid = account !== '' && day !== '' && day <= today()
  const paying = useMutation({
    mutationFn: () =>
      payWages(client, {
        wage_payment_ids: lines.flatMap(({ wage_payment_id: id }) => (id ? [id] : [])),
        cash_account_id: account,
        paid_on: day,
      }),
    onSuccess: () => {
      keepChoice(account)
      onPaid()
      toast(texts.paid)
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
        if (isValid) paying.mutate()
      }}
    >
      <p>
        {isBrought
          ? texts.bringBody.replace('{total}', formatRupiah(brought))
          : texts.payBody.replace('{total}', formatRupiah(paid))}
      </p>
      {isBrought ? null : <BroughtNote lines={lines} />}
      <SelectField
        label={isBrought ? messages.cashAdvance.cashInto : messages.purchase.cashAccount}
        hint={
          accounts.data && choices.length === 0
            ? messages.purchase.noCashAccount
            : undefined
        }
        error={isChecked && !account ? texts.checkAccount : undefined}
        choices={[{ value: '', label: messages.form.choose }, ...choices]}
        value={account}
        onChange={({ target }) => setChosen(target.value)}
      />
      <FormField
        label={texts.paidOn}
        type="date"
        max={today()}
        error={isChecked && !(day && day <= today()) ? texts.checkDay : undefined}
        value={day}
        onChange={({ target }) => setDay(target.value)}
      />
      <FormError error={paying.error} />
      <Button type="submit" pending={paying.isPending}>
        {isBrought ? texts.markBrought : texts.markPaid}
      </Button>
    </form>
  )
}
