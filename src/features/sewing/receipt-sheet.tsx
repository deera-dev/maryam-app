import { cn } from '@/shared/cn'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PaperSheet, receiptPaper } from '@/shared/print/paper'
import { PrintHeading } from '@/shared/print/print-heading'
import type { Receipt, ReceiptRow } from './receipt-requests'

const texts = messages.productionReceipt
export const rowsPerReceipt = 15
const cell = 'border-[0.35mm] border-current px-[1mm]'
const center = `${cell} text-center`
const widths = [8, 0, 14, 16, 26, 26, 19, 14, 15, 42, 18]
const signers = ['production', 'finishing', 'warehouse'] as const

type ReceiptSheetProps = {
  receipt: Receipt
  size: Receipt['sizes'][number]
  rows: ReceiptRow[]
  offset: number
  isLast: boolean
}

export function ReceiptSheet(props: ReceiptSheetProps) {
  const { receipt, size, rows, offset, isLast } = props
  const facts = [
    [texts.model, receipt.code],
    [texts.day, formatDay(receipt.cut_on)],
    [messages.cutter.title, receipt.cutter_name],
    [texts.fabric, receipt.fabric_names],
    [messages.size.title, size.name],
  ] as const
  const blanks = rowsPerReceipt - rows.length

  return (
    <PaperSheet
      paper={receiptPaper}
      label={`${receipt.code} ${size.name}`}
      className="gap-[3mm] px-[9mm] py-[14mm] font-[Arial,Helvetica,sans-serif] font-semibold text-[3.4mm]"
    >
      <PrintHeading title={texts.title} />
      <div className="flex items-stretch gap-[3mm]">
        <dl className="min-w-0 flex-1">
          {facts.map(([label, value]) => (
            <div
              key={label}
              className="flex items-baseline gap-[2mm] border-current border-b-[0.3mm] py-[0.5mm]"
            >
              <dt className="w-[31mm] shrink-0">{label}</dt>
              <dd className="min-w-0 truncate font-bold text-[4mm]">{value}</dd>
            </div>
          ))}
        </dl>
        {signers.map((signer) => (
          <div
            key={signer}
            className="flex w-[31mm] shrink-0 flex-col items-center justify-between border-[0.35mm] border-current p-[1.5mm]"
          >
            <span className="font-bold">{texts.signers[signer]}</span>
            <span className="w-full border-current border-t-[0.3mm] pt-[0.5mm] text-center text-[2.6mm]">
              {texts.signature}
            </span>
          </div>
        ))}
      </div>
      <table className="w-full table-fixed border-collapse leading-tight">
        <colgroup>
          {texts.columns.map((column, index) => (
            <col
              key={column}
              style={widths[index] ? { width: `${widths[index]}mm` } : undefined}
            />
          ))}
        </colgroup>
        <thead>
          <tr className="h-[10mm] font-bold text-[2.9mm]">
            {texts.columns.map((column) => (
              <th key={column} className={center}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <FilledRow key={row.number} row={row} place={offset + index + 1} />
          ))}
          {Array.from({ length: blanks }, (_, index) => offset + rows.length + index + 1).map(
            (place) => (
              <tr key={place} className="h-[8.5mm]">
                <td className={center}>{place}</td>
                {texts.columns.slice(1).map((column) => (
                  <td key={column} className={cell} />
                ))}
              </tr>
            ),
          )}
          {isLast ? <TotalRow rows={size.rows} /> : null}
        </tbody>
      </table>
    </PaperSheet>
  )
}

function FilledRow({ row, place }: { row: ReceiptRow; place: number }) {
  const { is_inspected, passed, rejected } = row
  return (
    <tr className="h-[8.5mm]">
      <td className={center}>{place}</td>
      <td className={cn(cell, 'truncate font-bold')}>{row.maker_name}</td>
      <td className={cn(center, 'font-bold')}>{row.maker_code}</td>
      <td className={cn(center, 'font-bold')}>{formatNumber(row.quantity)}</td>
      <td className={center}>{formatDay(row.taken_on)}</td>
      <td className={center}>{row.handed_in_on ? formatDay(row.handed_in_on) : ''}</td>
      <td className={center}>{is_inspected ? formatNumber(passed + rejected) : ''}</td>
      <td className={center}>{is_inspected ? formatNumber(passed) : ''}</td>
      <td className={center}>{rejected ? formatNumber(rejected) : ''}</td>
      <td className={cn(cell, 'truncate text-[2.9mm]')}>{row.note}</td>
      <td className={cell} />
    </tr>
  )
}

function TotalRow({ rows }: { rows: ReceiptRow[] }) {
  const passed = rows.reduce((sum, row) => sum + row.passed, 0)
  return (
    <tr className="h-[8.5mm] font-bold">
      <td colSpan={3} className={cn(cell, 'text-right')}>
        {texts.total}
      </td>
      <td className={center}>
        {formatNumber(rows.reduce((sum, row) => sum + row.quantity, 0))}
      </td>
      <td colSpan={3} className={cn(cell, 'text-right')}>
        {texts.result}
      </td>
      <td className={center}>{passed ? formatNumber(passed) : ''}</td>
      <td colSpan={3} className={cell} />
    </tr>
  )
}
