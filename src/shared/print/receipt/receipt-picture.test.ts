import { afterEach, expect, it, vi } from 'vitest'
import { fakeCanvas } from '../../../../tests/fake-canvas'
import { drawReceipt, splitReceipt } from './draw-receipt'
import { findBands, receiptPictureJob } from './receipt-picture-job'

const asText = (job: Uint8Array) => String.fromCharCode(...job)

function picture(rows: number, inked: number[]) {
  const dots = new Uint8Array(72 * rows).fill(255)
  for (const row of inked) dots[row * 72 + 10] = 0
  return { dots, bytesPerRow: 72, rows }
}

afterEach(() => vi.restoreAllMocks())

it('sends only the parts of the picture that hold ink', () => {
  const bands = findBands(picture(40, [2, 5, 30]))
  expect(bands).toEqual([
    { top: 2, bottom: 6, left: 10, right: 11 },
    { top: 30, bottom: 31, left: 10, right: 11 },
  ])
  const job = asText(receiptPictureJob([picture(40, [2, 5, 30])], '80'))
  expect(job).toMatch(/^SIZE 78 mm,6 mm\r\nGAP 0 mm,0 mm\r\nDIRECTION 0\r\nCLS\r\n/)
  expect(job).toContain('BITMAP 104,2,1,4,0,\x00\xff\xff\x00\r\n')
  expect(job).toContain('BITMAP 104,30,1,1,0,\x00\r\n')
  expect(job).toMatch(/PRINT 1,1\r\n$/)
  expect(job).not.toContain('TEAR')
})

it('feeds the paper to the edge only after the last part of a long receipt', () => {
  const job = asText(receiptPictureJob([picture(80, [1]), picture(80, [1])], '58'))
  expect(job.match(/SET TEAR (ON|OFF)|SIZE [^\r]+/g)).toEqual([
    'SET TEAR OFF',
    'SIZE 58 mm,10 mm',
    'SET TEAR ON',
    'SIZE 58 mm,11 mm',
  ])
})

it('cuts a receipt that is too long for the printer between two lines', () => {
  const lines = Array.from({ length: 200 }, (_, row) => ({
    text: `${row}`,
    isTall: row % 50 === 0,
  }))
  const pages = splitReceipt(lines, 140)
  expect(pages.flatMap((page) => page.lines)).toEqual(lines)
  expect(pages.length).toBe(3)
  for (const { rows } of pages) expect(rows).toBeLessThanOrEqual(2_600)
  expect(pages.map(({ top }) => top)).toEqual([140, 0, 0])
})

it('draws each letter as wide as the printer writes it', () => {
  const drawing = fakeCanvas()
  const [page] = drawReceipt([{ text: 'Rp 10', isCentered: true, isTall: true }], '80')
  expect(page).toMatchObject({ bytesPerRow: 72 })
  expect(page?.dots).toHaveLength(72 * (page?.rows ?? 0))
  expect(drawing.scale).toHaveBeenLastCalledWith(1.2, 2)
  expect(drawing.fillText).toHaveBeenCalledWith('Rp 10', 0, 0)
})
