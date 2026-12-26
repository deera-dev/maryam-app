import { blankCanvas } from '../blank-canvas'
import { type ReceiptLine, type ReceiptWidth, receiptColumns } from './receipt-lines'
import { paintReceiptLogo, receiptLogoSize } from './receipt-logo'

const letterWidth = 12
const lineHeight = 28
const textSize = 21
const logoGap = 16
const mostRows = 2_600

export type ReceiptPicture = { dots: Uint8Array; bytesPerRow: number; rows: number }

const heightOf = ({ isTall }: ReceiptLine) => lineHeight * (isTall ? 2 : 1)

export function splitReceipt(lines: ReceiptLine[], firstTop: number) {
  const pages: { top: number; rows: number; lines: ReceiptLine[] }[] = [
    { top: firstTop, rows: firstTop, lines: [] },
  ]
  for (const line of lines) {
    let page = pages.at(-1)
    if (!page || page.rows + heightOf(line) > mostRows) {
      page = { top: 0, rows: 0, lines: [] }
      pages.push(page)
    }
    page.lines.push(line)
    page.rows += heightOf(line)
  }
  return pages
}

function paintLine(
  context: CanvasRenderingContext2D,
  line: ReceiptLine,
  { top, columns }: { top: number; columns: number },
) {
  const { text, isCentered, isStrong, isTall } = line
  const indent = isCentered ? Math.floor((columns - text.length) / 2) : 0
  context.save()
  context.font = `${isStrong ? 'bold ' : ''}${textSize}px "Roboto Mono", "Courier New", monospace`
  context.textBaseline = 'middle'
  context.translate(indent * letterWidth, top + heightOf(line) / 2)
  context.scale(letterWidth / context.measureText('0').width, isTall ? 2 : 1)
  context.fillText(text, 0, 0)
  context.restore()
}

export function drawReceipt(lines: ReceiptLine[], width: ReceiptWidth): ReceiptPicture[] {
  const columns = receiptColumns[width]
  const dotsPerRow = columns * letterWidth
  const pages = splitReceipt(lines, receiptLogoSize.height + logoGap)
  return pages.map(({ top, rows, lines: own }) => {
    const { context, read } = blankCanvas(dotsPerRow, rows)
    if (top > 0) paintReceiptLogo(context, (dotsPerRow - receiptLogoSize.width) / 2)
    let at = top
    for (const line of own) {
      paintLine(context, line, { top: at, columns })
      at += heightOf(line)
    }
    return { dots: read(), bytesPerRow: dotsPerRow / 8, rows }
  })
}
