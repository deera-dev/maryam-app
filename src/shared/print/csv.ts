import { downloadFile } from './download-file'

type Cell = string | number | null

const separator = ';'

function writeCell(value: Cell) {
  if (value === null) return ''
  if (typeof value === 'number') return String(value).replace('.', ',')
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function toCsv(rows: Cell[][]) {
  return rows.map((row) => row.map(writeCell).join(separator)).join('\r\n')
}

export function downloadCsv(fileName: string, rows: Cell[][]) {
  const file = new Blob([`\uFEFF${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' })
  downloadFile(fileName, file)
}
