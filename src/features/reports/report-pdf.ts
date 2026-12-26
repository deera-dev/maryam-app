import { formatDay, formatDayAndTime, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import {
  dayPattern,
  type FileCell,
  type FileColumn,
  type ReportFile,
} from './report-file'

const texts = messages.report
const margin = 12
const mostUpright = 5

function write(cell: FileCell, kind: FileColumn['kind'] | undefined) {
  if (cell === null) return ''
  if (typeof cell === 'number') return formatNumber(cell)
  return kind === 'date' && dayPattern.test(cell) ? formatDay(cell) : cell
}

export async function toPdf({ title, about, columns, rows, totals }: ReportFile) {
  const writeRow = (cells: FileCell[]) =>
    cells.map((cell, index) => write(cell, columns[index]?.kind))
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const pdf = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: columns.length > mostUpright ? 'landscape' : 'portrait',
    compress: true,
  })
  const width = pdf.internal.pageSize.getWidth()
  const height = pdf.internal.pageSize.getHeight()

  pdf.setFont('helvetica', 'bold').setFontSize(16).text(title, margin, 18)
  pdf.setFont('helvetica', 'normal').setFontSize(10)
  const lines: string[] = about.flatMap((line) =>
    pdf.splitTextToSize(line, width - 2 * margin),
  )
  pdf.text(lines, margin, 25)

  autoTable(pdf, {
    startY: 25 + lines.length * 4.6,
    margin: { left: margin, right: margin, bottom: 16 },
    head: [columns.map(({ label }) => label)],
    body: rows.map(writeRow),
    foot: [writeRow(totals)],
    showFoot: 'lastPage',
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 1.8, lineColor: 215, textColor: 20 },
    headStyles: { fontStyle: 'bold', lineWidth: { bottom: 0.4 }, lineColor: 60 },
    bodyStyles: { lineWidth: { bottom: 0.1 } },
    footStyles: { fontStyle: 'bold', lineWidth: { top: 0.4 }, lineColor: 60 },
    didParseCell: ({ cell, column }) => {
      const kind = columns[column.index]?.kind
      cell.styles.halign = kind === 'text' || kind === 'date' ? 'left' : 'right'
    },
  })

  const pages = pdf.getNumberOfPages()
  const printed = texts.printedAt.replace(
    '{time}',
    formatDayAndTime(new Date().toISOString()),
  )
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page).setFontSize(8)
    pdf.text(printed, margin, height - 8)
    const place = texts.page
      .replace('{page}', String(page))
      .replace('{pages}', String(pages))
    pdf.text(place, width - margin, height - 8, { align: 'right' })
  }
  return pdf.output('blob')
}
