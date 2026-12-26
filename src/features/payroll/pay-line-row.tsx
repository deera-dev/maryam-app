import { Link } from '@tanstack/react-router'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { payLinePage } from './pay-line-table'
import { PayStatusBadge } from './pay-status'
import type { PayLine } from './payroll-requests'

const texts = messages.payroll

function describe(line: PayLine) {
  return [
    (line.pieces > 0 || (line.finishing_pieces === 0 && line.cutting_pieces === 0)) &&
      messages.cutting.pieces.replace('{amount}', formatNumber(line.pieces)),
    line.finishing_pieces > 0 &&
      texts.finishingPieces.replace('{amount}', formatNumber(line.finishing_pieces)),
    line.cutting_pieces > 0 &&
      texts.cuttingPieces.replace('{amount}', formatNumber(line.cutting_pieces)),
    line.repayment > 0 && texts.repaid.replace('{amount}', formatRupiah(line.repayment)),
    line.new_advances > 0 &&
      texts.advanced.replace('{amount}', formatRupiah(line.new_advances)),
    line.has_account ? null : messages.worker.noAccount,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function PayLineRow({ line, payday }: { line: PayLine; payday: string }) {
  return (
    <Link {...payLinePage(line, payday)} className={rowClasses}>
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
