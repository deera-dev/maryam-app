import { beforeEach, expect, it, vi } from 'vitest'
import { fakeCanvas } from '../../../tests/fake-canvas'
import { a4Landscape, cardPaper, receiptPaper } from './paper'
import { sheetsToPdf, toBlackAndWhite } from './sheet-pdf'

const pdf = vi.hoisted(() => ({
  created: vi.fn(),
  addPage: vi.fn(),
  addImage: vi.fn(),
  output: () => 'data:application/pdf;base64,UERG',
}))
vi.mock('jspdf', () => ({
  jsPDF: class {
    addPage = pdf.addPage
    addImage = pdf.addImage
    output = pdf.output
    constructor(options: object) {
      pdf.created(options)
    }
  },
}))
vi.mock('html-to-image', () => ({
  toCanvas: async () => document.createElement('canvas'),
}))

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(document, { fonts: { ready: Promise.resolve() } })
})

const sheet = () => document.createElement('article')

it('makes a page of exactly the paper size for every sheet, with the shift', async () => {
  const drawing = fakeCanvas()
  const made = await sheetsToPdf([sheet(), sheet()], cardPaper, { top: 2, left: -1 })
  expect(made).toBe('UERG')
  expect(pdf.created).toHaveBeenCalledWith(
    expect.objectContaining({ unit: 'mm', format: [60, 100], orientation: 'portrait' }),
  )
  expect(pdf.addPage).toHaveBeenCalledOnce()
  expect(pdf.addImage).toHaveBeenCalledWith(expect.any(String), 'PNG', 0, 0, 60, 100)
  const [, left, top] = drawing.drawImage.mock.calls[0] ?? []
  expect(left).toBeCloseTo(-300 / 25.4)
  expect(top).toBeCloseTo((2 * 300) / 25.4)
  expect(drawing.rotate).not.toHaveBeenCalled()
  expect(drawing.putImageData).not.toHaveBeenCalled()
})

it('turns a wide sheet onto upright paper', async () => {
  const drawing = fakeCanvas()
  await sheetsToPdf([sheet()], a4Landscape, { top: 0, left: 0 })
  expect(pdf.addImage).toHaveBeenCalledWith(expect.any(String), 'PNG', 0, 0, 210, 297)
  expect(drawing.rotate).toHaveBeenCalledWith(-Math.PI / 2)
})

it('leaves no grey for the dot matrix printer', async () => {
  const drawing = fakeCanvas()
  await sheetsToPdf([sheet()], receiptPaper, { top: 0, left: 0 })
  expect(drawing.putImageData).toHaveBeenCalledOnce()

  const pixels = Uint8ClampedArray.from([120, 120, 120, 80, 220, 220, 220, 255])
  toBlackAndWhite(pixels)
  expect([...pixels]).toEqual([0, 0, 0, 255, 255, 255, 255, 255])
})
