export const receiptWidths = ['58', '80'] as const
export type ReceiptWidth = (typeof receiptWidths)[number]

export const receiptColumns: Record<ReceiptWidth, number> = { '58': 32, '80': 48 }

export type ReceiptLine = {
  text: string
  isCentered?: boolean
  isStrong?: boolean
  isTall?: boolean
}

const replacements: [RegExp, string][] = [
  [/\p{M}/gu, ''],
  [/\s/gu, ' '],
  [/[‘’]/gu, "'"],
  [/[“”]/gu, '"'],
  [/[–—·•]/gu, '-'],
  [/×/gu, 'x'],
  [/[^\x20-\x7e]/gu, '?'],
]

export function toPlainText(text: string) {
  return replacements.reduce(
    (plain, [found, replacement]) => plain.replace(found, replacement),
    text.normalize('NFD'),
  )
}

function cutWord(word: string, width: number) {
  const parts: string[] = []
  for (let start = 0; start < word.length; start += width) {
    parts.push(word.slice(start, start + width))
  }
  return parts
}

export function wrapText(text: string, width: number): string[] {
  const words = toPlainText(text)
    .split(' ')
    .filter(Boolean)
    .flatMap((word) => cutWord(word, width))
  const lines: string[] = []
  for (const word of words) {
    const last = lines.at(-1)
    if (last !== undefined && last.length + 1 + word.length <= width) {
      lines[lines.length - 1] = `${last} ${word}`
    } else {
      lines.push(word)
    }
  }
  return lines
}

export function startLines(text: string, columns: number, indent = 0): ReceiptLine[] {
  return wrapText(text, columns - indent).map((line) => ({
    text: `${' '.repeat(indent)}${line}`,
  }))
}

export function centeredLines(text: string, columns: number): ReceiptLine[] {
  return text
    .split('\n')
    .flatMap((part) => wrapText(part, columns))
    .map((line) => ({ text: line, isCentered: true }))
}

export function pairLines(name: string, value: string, columns: number): ReceiptLine[] {
  const end = toPlainText(value)
  const lines = wrapText(name, columns)
  const last = lines.pop() ?? ''
  const room = columns - last.length - end.length
  return room >= 1
    ? [...lines, `${last}${' '.repeat(room)}${end}`].map((text) => ({ text }))
    : [...lines, last, end.padStart(columns)].map((text) => ({ text }))
}

export const ruleLine = (columns: number): ReceiptLine => ({ text: '-'.repeat(columns) })
