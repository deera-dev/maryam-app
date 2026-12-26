import { Link } from '@tanstack/react-router'
import { formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import type { SalaryLine } from './salary-requests'
import { SalaryStatusBadge } from './salary-status'
import { salaryLinePage } from './salary-table'

const texts = messages.salary

function describe(line: SalaryLine) {
  return joinFacts([
    line.is_closed && texts.accountClosed,
    line.additions > 0 && texts.added.replace('{amount}', formatRupiah(line.additions)),
    line.deductions > 0 && texts.taken.replace('{amount}', formatRupiah(line.deductions)),
    line.repayment > 0 && texts.repaid.replace('{amount}', formatRupiah(line.repayment)),
  ])
}

export function SalaryRow({ line, month }: { line: SalaryLine; month: string }) {
  const facts = describe(line)
  return (
    <Link {...salaryLinePage(line, month)} className={rowClasses}>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg leading-tight tracking-tight">
          {line.staff_name}
        </span>
        {facts ? (
          <span className="break-words text-muted-foreground">{facts}</span>
        ) : null}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {line.status === 'unset' ? null : (
          <span className="title text-xl">{formatRupiah(line.amount)}</span>
        )}
        <SalaryStatusBadge status={line.status} />
      </span>
    </Link>
  )
}
