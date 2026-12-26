import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { transferLabel } from './split-transfers'

const texts = messages.payroll

type Amounts = {
  sewing_wage: number
  finishing_wage: number
  cutting_wage: number
  additions: number
  deductions: number
  new_advances: number
  repayment: number
  transfer_amount: number
  balance_after: number
}

export function PayBreakdown({ amounts }: { amounts: Amounts }) {
  const parts: [string, number][] = [
    [texts.finishingWage, amounts.finishing_wage],
    [texts.cuttingWage, amounts.cutting_wage],
    [texts.additions, amounts.additions],
    [texts.deductions, -amounts.deductions],
    [texts.newAdvances, amounts.new_advances],
    [texts.repayment, -amounts.repayment],
  ]
  return (
    <dl className="panel flex flex-col gap-2 p-4">
      {amounts.sewing_wage > 0 || amounts.finishing_wage + amounts.cutting_wage === 0 ? (
        <Part label={texts.sewingWage} amount={amounts.sewing_wage} />
      ) : null}
      {parts
        .filter(([, amount]) => amount !== 0)
        .map(([label, amount]) => (
          <Part key={label} label={label} amount={amount} />
        ))}
      <div className="flex items-baseline justify-between gap-4 border-border border-t pt-3">
        <dt className="font-bold">{transferLabel(amounts.transfer_amount)}</dt>
        <dd className="title text-2xl">
          {formatRupiah(Math.abs(amounts.transfer_amount))}
        </dd>
      </div>
      <Part label={texts.balanceAfter} amount={amounts.balance_after} />
    </dl>
  )
}

function Part({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="min-w-0 break-words text-muted-foreground">{label}</dt>
      <dd className="shrink-0 font-semibold">{formatRupiah(amount)}</dd>
    </div>
  )
}
