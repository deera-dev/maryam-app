import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { moveToNextField } from '@/shared/drafts/next-field'
import { formatRupiah, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { readPayment, type Typed } from './pay-choices'
import { PayPerson } from './pay-person'
import { paySalaries } from './pay-requests'
import type { SalaryLine } from './salary-requests'

const texts = messages.salary

type PayFormProps = { lines: SalaryLine[]; month: string; onPaid: () => void }

export function PayForm({ lines, month, onPaid }: PayFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const accounts = useChoices('cash_accounts')
  const choices = inUse(accounts.data)
  const { likelyChoice, keepChoice } = useLastChoice('salary-account')
  const [left, setLeft] = useState(() =>
    lines.length > 1 ? lines.filter((line) => line.is_closed).map(({ id }) => id) : [],
  )
  const [typed, setTyped] = useState<Typed>({})
  const [chosen, setChosen] = useState('')
  const [day, setDay] = useState(today())
  const [isChecked, setChecked] = useState(false)

  const account = chosen || likelyChoice(choices)
  const people = lines
    .filter(({ id }) => !left.includes(id))
    .map((line) => readPayment(line, typed))
  const total = people.reduce((sum, { amount }) => sum + amount, 0)
  const needsAccount = total > 0 && account === ''
  const isPast = day !== '' && day <= today()
  const isValid =
    people.length > 0 && people.every(({ error }) => !error) && !needsAccount && isPast

  const paying = useMutation({
    mutationFn: () =>
      paySalaries(client, brand.id, {
        month,
        payments: people.map(({ line, repayment }) => ({
          staff_id: line.staff_id,
          repayment,
        })),
        cash_account_id: account,
        paid_on: day,
        expected_total: total,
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
      onKeyDown={moveToNextField}
      onSubmit={(event) => {
        event.preventDefault()
        setChecked(true)
        if (isValid) paying.mutate()
      }}
    >
      <p>{texts.payBody}</p>
      <ul aria-label={texts.payees} className="flex flex-col gap-3">
        {lines.map((line) => (
          <PayPerson
            key={line.id}
            payment={readPayment(line, typed)}
            isPaid={!left.includes(line.id)}
            isOnly={lines.length === 1}
            onChoose={(isPaid) =>
              setLeft(isPaid ? left.filter((id) => id !== line.id) : [...left, line.id])
            }
            onRepay={(text) => setTyped({ ...typed, [line.staff_id]: text })}
          />
        ))}
      </ul>
      <SelectField
        label={messages.purchase.cashAccount}
        hint={
          accounts.data && choices.length === 0
            ? messages.purchase.noCashAccount
            : undefined
        }
        error={isChecked && needsAccount ? messages.payroll.checkAccount : undefined}
        choices={[{ value: '', label: messages.form.choose }, ...choices]}
        value={account}
        onChange={({ target }) => setChosen(target.value)}
      />
      <FormField
        label={messages.payroll.paidOn}
        type="date"
        max={today()}
        error={isChecked && !isPast ? messages.payroll.checkDay : undefined}
        value={day}
        onChange={({ target }) => setDay(target.value)}
      />
      <FormError error={paying.error} />
      <p role="status" className="title text-2xl">
        {people.length > 0
          ? texts.payTotal.replace('{amount}', formatRupiah(total))
          : texts.nobody}
      </p>
      <Button type="submit" pending={paying.isPending}>
        {messages.salary.pay}
      </Button>
    </form>
  )
}
