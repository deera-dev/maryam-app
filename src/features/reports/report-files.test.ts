import { strFromU8, unzipSync } from 'fflate'
import { expect, it } from 'vitest'
import { reportRow } from '../../../tests/fake-report'
import { makeReportFile } from './report-file'
import { toPdf } from './report-pdf'
import type { ReportRow } from './report-requests'
import { viewOf } from './report-types'
import { toXlsx } from './report-xlsx'
import { salesReport } from './views/sales-report'

const totals = { quantity: 3, amount: 1_100_000, discount: 0 }
const row = (id: string, amounts: ReportRow['amounts'], changes = {}) =>
  ({ ...reportRow(id, amounts, changes), totals }) as unknown as ReportRow

function fileOf(by: string, rows: ReportRow[]) {
  return makeReportFile({
    report: salesReport,
    view: viewOf(salesReport, by),
    brandName: 'Brand Contoh',
    rows,
    about: ['W-001', undefined],
    note: 'Catatan contoh',
    days: ['2026-12-01', '2026-12-24'],
  })
}

const receipts = fileOf('document', [
  row(
    'one',
    { quantity: 2, amount: 1_000_000, discount: null },
    {
      name: 'ST-1',
      detail: 'Toko contoh',
      day: '2026-12-24',
    },
  ),
  row(
    'two',
    { quantity: 1, amount: 100_000, discount: null },
    {
      name: '=1+1',
      day: '2026-12-23',
    },
  ),
])

it('puts every row and the total in one file', () => {
  expect(receipts).toEqual({
    fileName: expect.stringMatching(/^laporan-penjualan-nota-\d{4}-\d{2}-\d{2}$/),
    title: 'Laporan penjualan',
    about: [
      'Brand Contoh',
      '1 Des 2026 sampai 24 Des 2026',
      'Dihitung per nota, W-001',
      'Catatan contoh',
    ],
    columns: [
      { label: 'Nomor', kind: 'text' },
      { label: 'Tanggal', kind: 'date' },
      { label: 'Keterangan', kind: 'text' },
      { label: 'Pcs', kind: 'pieces' },
      { label: 'Penjualan (Rp)', kind: 'money' },
    ],
    rows: [
      ['ST-1', '2026-12-24', 'Toko contoh', 2, 1_000_000],
      ['=1+1', '2026-12-23', null, 1, 100_000],
    ],
    totals: ['Total', null, null, 3, 1_100_000],
  })
})

async function partsOf(content: Blob) {
  const parts = unzipSync(new Uint8Array(await content.arrayBuffer()))
  return Object.fromEntries(
    Object.entries(parts).map(([name, part]) => [name, strFromU8(part)]),
  )
}

it('writes real numbers and dates to Excel, and never a formula', async () => {
  const parts = await partsOf(await toXlsx(receipts))
  const sheet = parts['xl/worksheets/sheet1.xml'] ?? ''
  expect(sheet).toContain('<v>1100000</v>')
  expect(sheet).toContain('<v>46380</v>')
  expect(sheet).not.toContain('<f>')
  expect(parts['xl/sharedStrings.xml']).toContain('=1+1')
})

it('writes a PDF with as many pages as it needs', async () => {
  const days = Array.from({ length: 60 }, (_, index) =>
    row(
      String(index),
      { quantity: 1, amount: 1000, shipping: 0, discount: 0, documents: 1 },
      {
        day: '2026-12-24',
      },
    ),
  )
  const read = async (content: Blob) =>
    new TextDecoder('latin1').decode(await content.arrayBuffer())
  expect(await read(await toPdf(fileOf('day', days)))).toMatch(/\/Count [2-9]/)
  expect(await read(await toPdf(receipts))).toMatch(/\/Count 1\b/)
})
