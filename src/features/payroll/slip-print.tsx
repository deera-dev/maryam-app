import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PrintHeading } from '@/shared/print/print-heading'
import type { PayLine } from './payroll-requests'
import type { PayrollCut, PayrollExtra } from './report-requests'
import { transferLabel } from './split-transfers'
import type { LevelRow } from './week-recap'

const texts = messages.payrollPrint
const mostExtras = 7
const mostCuts = 9
const taken = new Set([
  'deduction',
  'defect',
  'cutting_deduction',
  'wage_correction_deduction',
])

type SlipPrintProps = {
  line: PayLine
  payday: string
  levels: LevelRow[]
  extras: PayrollExtra[]
  cuts: PayrollCut[]
}

type Row = { id: string; label: string; amount: number }

function describeExtra({ kind, title }: PayrollExtra) {
  if (title && (kind === 'addition' || kind === 'deduction')) return title
  const name = messages.payroll.kinds[kind]
  return title ? `${name}: ${title}` : name
}

function listExtras(extras: PayrollExtra[]): Row[] {
  return extras.map((extra) => ({
    id: extra.id,
    label: describeExtra(extra),
    amount: taken.has(extra.kind) ? -extra.amount : extra.amount,
  }))
}

function shorten(rows: Row[], most: number): Row[] {
  if (rows.length <= most) return rows
  const rest = rows.slice(most - 1)
  return [
    ...rows.slice(0, most - 1),
    {
      id: `rest-${rest[0]?.id}`,
      label: texts.others.replace('{amount}', formatNumber(rest.length)),
      amount: rest.reduce((sum, { amount }) => sum + amount, 0),
    },
  ]
}

function describeCut({ code, spreads, rate, pieces, is_correction }: PayrollCut) {
  return is_correction
    ? `${messages.payroll.kinds.cutting_deduction}: ${code}`
    : texts.cut
        .replace('{code}', code)
        .replace('{spreads}', String(spreads))
        .replace('{pieces}', formatNumber(pieces))
        .replace('{rate}', formatNumber(rate))
}

export function SlipPrint({ line, payday, levels, extras, cuts }: SlipPrintProps) {
  const rows: Row[] = [
    ...levels.map(({ level, pieces, wage }) => ({
      id: level,
      label: texts.sewn
        .replace('{level}', messages.printCards.levels[level])
        .replace('{amount}', formatNumber(pieces)),
      amount: wage,
    })),
    ...(line.finishing_wage > 0
      ? [
          {
            id: 'finishing',
            label: texts.finished.replace(
              '{amount}',
              formatNumber(line.finishing_pieces),
            ),
            amount: line.finishing_wage,
          },
        ]
      : []),
    ...shorten(
      cuts.map((cut) => ({ id: cut.id, label: describeCut(cut), amount: cut.amount })),
      mostCuts,
    ),
    ...shorten(listExtras(extras), mostExtras),
    ...(line.repayment > 0
      ? [{ id: 'repaid', label: messages.payroll.repayment, amount: -line.repayment }]
      : []),
  ]

  return (
    <section
      aria-label={`${line.worker_code} · ${line.worker_name}`}
      className="flex min-w-0 flex-col gap-[2.5mm] overflow-hidden border-[0.1mm] border-current border-dashed p-[6mm] text-[3.2mm]"
    >
      <PrintHeading title={texts.slip} detail={line.document_number ?? ''} />
      <div>
        <p className="break-words font-bold text-[4.4mm] leading-tight">
          {line.worker_code} · {line.worker_name}
        </p>
        <p>{messages.payroll.saturday.replace('{date}', formatDay(payday))}</p>
      </div>
      <dl className="flex flex-col gap-[1mm]">
        {rows.map(({ id, label, amount }) => (
          <div key={id} className="flex items-baseline justify-between gap-[3mm]">
            <dt className="line-clamp-2 min-w-0 break-words">{label}</dt>
            <dd className="shrink-0 tabular-nums">{formatRupiah(amount)}</dd>
          </div>
        ))}
        <div className="mt-[1mm] flex items-baseline justify-between border-current border-t-[0.3mm] pt-[1.5mm] font-bold text-[4.2mm]">
          <dt>{transferLabel(line.transfer_amount)}</dt>
          <dd className="tabular-nums">{formatRupiah(Math.abs(line.transfer_amount))}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt>{messages.cashAdvance.left}</dt>
          <dd className="tabular-nums">{formatRupiah(line.balance_after)}</dd>
        </div>
      </dl>
      <p className="mt-auto break-words">
        {line.account_number
          ? `${line.account_provider} ${line.account_number}, ${messages.worker.holder.replace('{name}', line.account_holder ?? '')}`
          : messages.worker.noAccount}
      </p>
      <p className="h-[14mm] w-[34mm] border-current border-b-[0.2mm] text-[2.8mm]">
        {texts.received}
      </p>
    </section>
  )
}
