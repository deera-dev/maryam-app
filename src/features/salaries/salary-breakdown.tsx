import { cn } from '@/shared/cn'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { SalaryLineKind } from './salary-requests'

const texts = messages.salary
const taken = new Set<SalaryLineKind>(['fixed_deduction', 'deduction'])

type Line = {
  id: string
  kind: SalaryLineKind
  label: string | null
  amount: number
  fits?: boolean
}

type SalaryBreakdownProps = {
  lines: Line[]
  line: { repayment: number; amount: number }
  balanceAfter?: number
}

export function nameLine({ kind, label }: Pick<Line, 'kind' | 'label'>) {
  if (kind === 'base') return texts.base
  if (kind === 'addition' || kind === 'deduction') return `${texts.kinds[kind]}: ${label}`
  return label ?? texts.kinds[kind]
}

export function signedAmount({ kind, amount }: Pick<Line, 'kind' | 'amount'>) {
  return taken.has(kind) ? -amount : amount
}

export function SalaryBreakdown({ lines, line, balanceAfter }: SalaryBreakdownProps) {
  return (
    <dl className="panel flex w-full flex-col gap-2 p-4">
      {lines.map((item) => (
        <Part
          key={item.id}
          label={
            item.fits === false
              ? `${nameLine(item)} (${texts.waitsNext})`
              : nameLine(item)
          }
          amount={signedAmount(item)}
          isLeftOut={item.fits === false}
        />
      ))}
      {line.repayment > 0 ? (
        <Part label={texts.repayment} amount={-line.repayment} />
      ) : null}
      <div className="flex items-baseline justify-between gap-4 border-border border-t pt-3">
        <dt className="font-bold">{texts.received}</dt>
        <dd className="title text-2xl">{formatRupiah(line.amount)}</dd>
      </div>
      {balanceAfter ? (
        <Part label={messages.payroll.balanceAfter} amount={balanceAfter} />
      ) : null}
    </dl>
  )
}

type PartProps = { label: string; amount: number; isLeftOut?: boolean }

function Part({ label, amount, isLeftOut = false }: PartProps) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="min-w-0 break-words text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'shrink-0 font-semibold',
          isLeftOut && 'text-muted-foreground line-through',
        )}
      >
        {formatRupiah(amount)}
      </dd>
    </div>
  )
}
