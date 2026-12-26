import { MaryamMark } from '@/shared/brand/maryam-mark'
import { cn } from '@/shared/cn'
import { PaperSheet } from '../paper'
import { type ReceiptLine, type ReceiptWidth, receiptColumns } from './receipt-lines'

const logoHeight = 14
const lineHeight = 3.5
const letterWidth = 0.6
const padding = 4

const printedWidth: Record<ReceiptWidth, number> = { '58': 48, '80': 72 }

export function receiptPaperSize(lines: ReceiptLine[], width: ReceiptWidth) {
  const rows = lines.reduce((sum, { isTall }) => sum + (isTall ? 2 : 1), 0)
  return {
    width: Number(width),
    height: Math.ceil(logoHeight + rows * lineHeight + padding * 2),
  }
}

type ReceiptSheetProps = { lines: ReceiptLine[]; width: ReceiptWidth; label: string }

export function ReceiptSheet({ lines, width, label }: ReceiptSheetProps) {
  const letters = printedWidth[width] / receiptColumns[width] / letterWidth
  return (
    <PaperSheet
      paper={receiptPaperSize(lines, width)}
      label={label}
      className="items-center rounded-lg print:rounded-none"
    >
      <div
        className="font-mono"
        style={{
          width: `${printedWidth[width]}mm`,
          padding: `${padding}mm 0`,
          fontSize: `${letters}mm`,
          lineHeight: `${lineHeight}mm`,
        }}
      >
        <div style={{ height: `${logoHeight}mm` }}>
          <MaryamMark className="mx-auto h-[11mm]" />
        </div>
        {lines
          .map((line, row) => ({ ...line, row }))
          .map((line) => (
            <p
              key={line.row}
              style={{ height: `${line.isTall ? lineHeight * 2 : lineHeight}mm` }}
              className={cn(
                'whitespace-pre',
                line.isCentered && 'text-center',
                line.isStrong && 'font-bold',
              )}
            >
              <span className={cn(line.isTall && 'inline-block origin-top scale-y-200')}>
                {line.text}
              </span>
            </p>
          ))}
      </div>
    </PaperSheet>
  )
}
