import type { ReceiptPicture } from './draw-receipt'
import type { ReceiptWidth } from './receipt-lines'

const dotsPerMm = 8
const blankByte = 0xff
const smallestGap = 8
const lastFeed = 8
const paperWidth: Record<ReceiptWidth, number> = { '58': 58, '80': 78 }

type Band = { top: number; bottom: number; left: number; right: number }

const write = (text: string) => new TextEncoder().encode(text)

export function findBands({ dots, bytesPerRow, rows }: ReceiptPicture): Band[] {
  const bands: Band[] = []
  for (let row = 0; row < rows; row++) {
    const bytes = dots.subarray(row * bytesPerRow, (row + 1) * bytesPerRow)
    const left = bytes.findIndex((byte) => byte !== blankByte)
    if (left === -1) continue
    const right = bytes.findLastIndex((byte) => byte !== blankByte) + 1
    const last = bands.at(-1)
    if (last && row - last.bottom < smallestGap) {
      last.bottom = row + 1
      last.left = Math.min(last.left, left)
      last.right = Math.max(last.right, right)
    } else {
      bands.push({ top: row, bottom: row + 1, left, right })
    }
  }
  return bands
}

function writeBand(
  { dots, bytesPerRow }: ReceiptPicture,
  { top, bottom, left, right }: Band,
  margin: number,
) {
  const bytes: Uint8Array[] = []
  for (let row = top; row < bottom; row++) {
    bytes.push(dots.subarray(row * bytesPerRow + left, row * bytesPerRow + right))
  }
  const place = `${margin + left * 8},${top},${right - left},${bottom - top}`
  return [write(`BITMAP ${place},0,`), ...bytes, write('\r\n')]
}

export function receiptPictureJob(pictures: ReceiptPicture[], width: ReceiptWidth) {
  const parts = pictures.flatMap((picture, page) => {
    const isLast = page === pictures.length - 1
    const margin = Math.floor((paperWidth[width] - picture.bytesPerRow) / 2) * 8
    const height = Math.ceil((picture.rows + (isLast ? lastFeed : 0)) / dotsPerMm)
    const tear = pictures.length > 1 ? `SET TEAR ${isLast ? 'ON' : 'OFF'}\r\n` : ''
    const size = `SIZE ${paperWidth[width]} mm,${height} mm\r\nGAP 0 mm,0 mm\r\n`
    return [
      write(`${tear}${size}DIRECTION 0\r\nCLS\r\n`),
      ...findBands(picture).flatMap((band) => writeBand(picture, band, margin)),
      write('PRINT 1,1\r\n'),
    ]
  })
  const job = new Uint8Array(parts.reduce((length, part) => length + part.length, 0))
  let at = 0
  for (const part of parts) {
    job.set(part, at)
    at += part.length
  }
  return job
}
