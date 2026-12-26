import { formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { MoneyField } from '@/shared/ui/money-field'
import { netSalary, type readPayment } from './pay-choices'

const texts = messages.salary

type PayPersonProps = {
  payment: ReturnType<typeof readPayment>
  isPaid: boolean
  isOnly: boolean
  onChoose: (isPaid: boolean) => void
  onRepay: (text: string) => void
}

export function PayPerson(props: PayPersonProps) {
  const { payment, isPaid, isOnly, onChoose, onRepay } = props
  const { line, text, amount, error } = payment
  const name = (
    <span className="min-w-0 flex-1 break-words font-bold text-lg">
      {joinFacts([line.staff_name, line.is_closed && texts.accountClosed])}
    </span>
  )
  const received = <span className="shrink-0 font-bold">{formatRupiah(amount)}</span>

  return (
    <li className="panel flex flex-col gap-3 p-4">
      {isOnly ? (
        <span className="flex items-center gap-3">
          {name}
          {received}
        </span>
      ) : (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="toggle"
            checked={isPaid}
            onChange={({ target }) => onChoose(target.checked)}
          />
          {name}
          {received}
        </label>
      )}
      {isPaid && line.balance > 0 ? (
        <MoneyField
          label={texts.repaymentOf.replace('{name}', line.staff_name)}
          hint={texts.owedAndNet
            .replace('{owed}', formatRupiah(line.balance))
            .replace('{net}', formatRupiah(netSalary(line)))}
          error={error}
          value={text}
          onChange={onRepay}
        />
      ) : null}
    </li>
  )
}
