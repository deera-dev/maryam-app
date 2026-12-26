import type { Paper } from './paper'
import type { Shift } from './print-shifts'

const pointsPerMm = 96 / 25.4
const dotMatrixDpi = 180
const inkDpi = 300
const lightestBlack = 190

export function toBlackAndWhite(data: Uint8ClampedArray) {
  for (let at = 0; at < data.length; at += 4) {
    const [red = 255, green = 255, blue = 255] = data.subarray(at, at + 3)
    const brightness = 0.299 * red + 0.587 * green + 0.114 * blue
    data.fill(brightness < lightestBlack ? 0 : 255, at, at + 3)
    data[at + 3] = 255
  }
}

async function drawPage(sheet: HTMLElement, paper: Paper, shift: Shift) {
  const { toCanvas } = await import('html-to-image')
  await document.fonts.ready
  const dpi = paper.isDotMatrix ? dotMatrixDpi : inkDpi
  const scale = dpi / 25.4
  const drawn = await toCanvas(sheet, {
    pixelRatio: dpi / 96,
    backgroundColor: '#ffffff',
    style: { margin: '0' },
  })

  const isTurned = paper.width > paper.height
  const page = document.createElement('canvas')
  page.width = Math.round((isTurned ? paper.height : paper.width) * scale)
  page.height = Math.round((isTurned ? paper.width : paper.height) * scale)
  const context = page.getContext('2d')
  if (!context) throw new Error('This browser cannot draw a page')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, page.width, page.height)
  if (isTurned) {
    context.translate(0, page.height)
    context.rotate(-Math.PI / 2)
  }
  context.drawImage(
    drawn,
    shift.left * scale,
    shift.top * scale,
    (sheet.offsetWidth / pointsPerMm) * scale,
    (sheet.offsetHeight / pointsPerMm) * scale,
  )
  if (paper.isDotMatrix) {
    const pixels = context.getImageData(0, 0, page.width, page.height)
    toBlackAndWhite(pixels.data)
    context.putImageData(pixels, 0, 0)
  }
  return page.toDataURL('image/png')
}

export async function sheetsToPdf(sheets: HTMLElement[], paper: Paper, shift: Shift) {
  const { jsPDF } = await import('jspdf')
  const format = [paper.width, paper.height].sort((short, long) => short - long)
  const [width = 0, height = 0] = format
  const pdf = new jsPDF({ unit: 'mm', format, orientation: 'portrait', compress: true })
  for (const [index, sheet] of sheets.entries()) {
    if (index > 0) pdf.addPage(format, 'portrait')
    pdf.addImage(await drawPage(sheet, paper, shift), 'PNG', 0, 0, width, height)
  }
  return pdf.output('datauristring').split(',')[1] ?? ''
}
