import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PrintHeading } from '@/shared/print/print-heading'
import type { SalarySlip } from './pay-requests'
import { nameLine, signedAmount } from './salary-breakdown'
import { formatMonth } from './salary-month'

const texts = messages.salary
const mostRows = 10

type Row = { id: string; label: string; amount: number }

export function listSlipRows({ lines, repayment }: SalarySlip): Row[] {
  const rows = lines.map((line) => ({
    id: line.id,
    label: nameLine(line),
    amount: signedAmount(line),
  }))
  const rest = rows.slice(mostRows - 1)
  const shown =
    rows.length <= mostRows
      ? rows
      : [
          ...rows.slice(0, mostRows - 1),
          {
            id: 'rest',
            label: messages.payrollPrint.others.replace(
              '{amount}',
              formatNumber(rest.length),
            ),
            amount: rest.reduce((sum, { amount }) => sum + amount, 0),
          },
        ]
  return repayment > 0
    ? [...shown, { id: 'repayment', label: texts.repayment, amount: -repayment }]
    : shown
}

export function SalarySlipPrint({ slip }: { slip: SalarySlip }) {
  return (
    <section
      aria-label={slip.staff_name}
      className="flex min-w-0 flex-col gap-[2.5mm] overflow-hidden border-[0.1mm] border-current border-dashed p-[6mm] text-[3.2mm]"
    >
      <PrintHeading title={texts.slip} detail={slip.document_number} />
      <div>
        <p className="line-clamp-2 break-words font-bold text-[4.4mm] leading-tight">
          {slip.staff_name}
        </p>
        <p>{formatMonth(slip.month)}</p>
      </div>
      <dl className="flex flex-col gap-[1mm]">
        {listSlipRows(slip).map(({ id, label, amount }) => (
          <div key={id} className="flex items-baseline justify-between gap-[3mm]">
            <dt className="line-clamp-2 min-w-0 break-words">{label}</dt>
            <dd className="shrink-0 tabular-nums">{formatRupiah(amount)}</dd>
          </div>
        ))}
        <div className="mt-[1mm] flex items-baseline justify-between border-current border-t-[0.3mm] pt-[1.5mm] font-bold text-[4.2mm]">
          <dt>{texts.received}</dt>
          <dd className="tabular-nums">{formatRupiah(slip.amount)}</dd>
        </div>
        {slip.repayment > 0 || slip.balance_after > 0 ? (
          <div className="flex items-baseline justify-between">
            <dt>{messages.cashAdvance.left}</dt>
            <dd className="tabular-nums">{formatRupiah(slip.balance_after)}</dd>
          </div>
        ) : null}
      </dl>
      <p className="mt-auto">{texts.paidOn.replace('{date}', formatDay(slip.paid_on))}</p>
      <p className="h-[14mm] w-[34mm] border-current border-b-[0.2mm] text-[2.8mm]">
        {messages.payrollPrint.received}
      </p>
    </section>
  )
}
