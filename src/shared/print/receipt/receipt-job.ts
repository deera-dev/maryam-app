import type { ReceiptLine, ReceiptWidth } from './receipt-lines'

export type ReceiptLogo = { dots: Uint8Array; bytesPerRow: number }

const startEscape = 0x1b
const startGroup = 0x1d
const lineFeed = 0x0a
const setUp = [startEscape, 0x40]
const align = (isCentered = false) => [startEscape, 0x61, isCentered ? 1 : 0]
const embolden = (isStrong = false) => [startEscape, 0x45, isStrong ? 1 : 0]
const heighten = (isTall = false) => [startGroup, 0x21, isTall ? 1 : 0]
const feed = (lines: number) => [startEscape, 0x64, lines]
const cut = [startGroup, 0x56, 0x42, 0]

const twoBytes = (value: number) => [value & 0xff, value >> 8]

function writeLogo({ dots, bytesPerRow }: ReceiptLogo) {
  return [
    ...align(true),
    ...[startGroup, 0x76, 0x30, 0],
    ...twoBytes(bytesPerRow),
    ...twoBytes(dots.length / bytesPerRow),
    ...dots,
    lineFeed,
  ]
}

function writeLine({ text, isCentered, isStrong, isTall }: ReceiptLine) {
  return [
    ...align(isCentered),
    ...embolden(isStrong),
    ...heighten(isTall),
    ...new TextEncoder().encode(text),
    lineFeed,
  ]
}

export function receiptJob(
  lines: ReceiptLine[],
  width: ReceiptWidth,
  logo: ReceiptLogo | null,
) {
  return Uint8Array.from([
    ...setUp,
    ...(logo ? writeLogo(logo) : []),
    ...lines.flatMap(writeLine),
    ...feed(4),
    ...(width === '80' ? cut : []),
  ])
}
