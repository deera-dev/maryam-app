import { Link, type LinkProps } from '@tanstack/react-router'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { PayStatusBadge } from './pay-status'
import type { PayLine } from './payroll-requests'

const texts = messages.payroll

function describe(line: PayLine) {
  return [
    messages.cutting.pieces.replace('{amount}', formatNumber(line.pieces)),
    line.repayment > 0 && texts.repaid.replace('{amount}', formatRupiah(line.repayment)),
    line.new_advances > 0 &&
      texts.advanced.replace('{amount}', formatRupiah(line.new_advances)),
    line.has_account ? null : messages.worker.noAccount,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function PayLineRow({ line, payday }: { line: PayLine; payday: string }) {
  const page: Pick<LinkProps, 'to' | 'params'> = line.wage_payment_id
    ? { to: '/payroll/slips/$slipId', params: { slipId: line.wage_payment_id } }
    : {
        to: '/payroll/$payday/$workerId',
        params: { payday, workerId: line.worker_id },
      }

  return (
    <Link {...page} className={rowClasses}>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg leading-tight tracking-tight">
          {line.worker_code} · {line.worker_name}
        </span>
        <span className="break-words text-muted-foreground">{describe(line)}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="title text-xl">{formatRupiah(line.transfer_amount)}</span>
        <PayStatusBadge status={line.status} />
      </span>
    </Link>
  )
}
