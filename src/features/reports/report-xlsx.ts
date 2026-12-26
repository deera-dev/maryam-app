import { dayPattern, type FileCell, type ReportFile } from './report-file'

const formats = {
  money: '#,##0',
  pieces: '#,##0',
  documents: '#,##0',
  number: '#,##0.##',
  models: '#,##0',
  percent: '0.0',
  date: 'd mmm yyyy',
  text: '@',
}
const widest = 44

function widthOf(cells: FileCell[]) {
  const longest = Math.max(...cells.map((cell) => String(cell ?? '').length))
  return Math.min(Math.max(longest + 3, 11), widest)
}

export async function toXlsx({ title, about, columns, rows, totals }: ReportFile) {
  const { default: writeXlsxFile } = await import(
    'write-excel-file/universal-single-thread'
  )
  const writeRow = (cells: FileCell[], style = {}) =>
    columns.map(({ kind }, index) => {
      const value = cells[index] ?? null
      if (value === null) return null
      if (typeof value === 'number') {
        return { value, type: Number, format: formats[kind], ...style }
      }
      return kind === 'date' && dayPattern.test(value)
        ? {
            value: new Date(value),
            type: Date,
            format: formats.date,
            align: 'left' as const,
            ...style,
          }
        : { value, type: String, wrap: true, ...style }
    })
  const bold = { fontWeight: 'bold' as const }

  return writeXlsxFile(
    [
      [{ value: title, type: String, fontSize: 16, ...bold }],
      ...about.map((line) => [{ value: line, type: String }]),
      [],
      columns.map(({ label, kind }) => ({
        value: label,
        type: String,
        wrap: true,
        align:
          kind === 'text' || kind === 'date' ? ('left' as const) : ('right' as const),
        ...bold,
      })),
      ...rows.map((row) => writeRow(row)),
      writeRow(totals, { ...bold, topBorderStyle: 'thin' as const }),
    ],
    {
      sheet: title,
      stickyRowsCount: about.length + 3,
      columns: columns.map(({ label }, index) => ({
        width: widthOf([
          label,
          totals[index] ?? null,
          ...rows.map((row) => row[index] ?? null),
        ]),
      })),
    },
  ).toBlob()
}
