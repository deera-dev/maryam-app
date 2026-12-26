import { expect, it } from 'vitest'
import type { WriteReceipt } from '@/shared/print/receipt/receipt-parts'
import { sampleReturn, sampleSale } from '../../../tests/sample-sales'
import { writeReturnReceipt, writeSaleReceipt } from './receipt-text'
import type { SalesReturn } from './return-requests'
import type { Sale } from './sale-requests'

const shop = { name: 'Maryam Premium', whatsapp: '0812', footer: 'Terima kasih' }
const textsOf = (receipt: WriteReceipt, columns: number) =>
  receipt(shop, columns).map(({ text }) => text)
const write = (sale: object, columns: number) =>
  textsOf(writeSaleReceipt({ ...sampleSale(), ...sale } as unknown as Sale), columns)
const writeReturn = (returned: object, columns: number) =>
  textsOf(
    writeReturnReceipt({ ...sampleReturn(), ...returned } as unknown as SalesReturn),
    columns,
  )

it('writes a set on one line with its colors under it, on 58 mm paper', () => {
  expect(write({}, 32)).toEqual([
    'Maryam Premium',
    'Toko 1',
    'Blok A',
    'WA 0812',
    '--------------------------------',
    'ST-2612-0001',
    '26 Des 2026 10.20',
    'Kasir: Rina',
    'Pembeli: Ani',
    '--------------------------------',
    'W-002-WLF Midi',
    ' 1 seri: Hitam, Putih',
    '2 pcs x 250.000          500.000',
    'W-003-WLF Midi',
    ' Merah 1',
    '1 pcs x 250.000          250.000',
    '--------------------------------',
    'Sebelum diskon           750.000',
    'Diskon                   -50.000',
    'Total                 Rp 700.000',
    'Tunai                    800.000',
    'Kembalian                100.000',
    '--------------------------------',
    'Terima kasih',
  ])
})

it('fits 80 mm paper, and leaves out what a sale does not have', () => {
  const lines = write(
    {
      payment_method: 'qris',
      discount: 0,
      subtotal: 700_000,
      cash_received: null,
      change: null,
      customer_name: null,
      status: 'voided',
      lines: sampleSale().lines.map((line) => ({ ...line, period_label: '27' })),
    },
    48,
  )
  expect(lines).toContain(`${'QRIS'.padEnd(41)}700.000`)
  expect(lines).toContain('W-002-WLF (27) Midi')
  expect(lines).toContain('DIBATALKAN')
  expect(lines.join('\n')).not.toMatch(/Diskon|Kembalian|Pembeli/)
  expect(lines.every((line) => line.length <= 48)).toBe(true)
})

it('writes what came back, from which sale, and the money given back', () => {
  expect(writeReturn({}, 32)).toEqual([
    'Maryam Premium',
    'Toko 1',
    'Blok A',
    'WA 0812',
    '--------------------------------',
    'RETUR',
    'RT-2612-0001',
    '26 Des 2026 11.20',
    'Dari struk: ST-2612-0001',
    'Kasir: Rina',
    'Pembeli: Ani',
    '--------------------------------',
    'W-003-WLF Midi',
    ' Merah 1',
    '1 pcs x 250.000          250.000',
    '--------------------------------',
    'Sebelum diskon           250.000',
    'Diskon                   -16.667',
    'Uang kembali          Rp 233.333',
    'Lewat                      Tunai',
    '--------------------------------',
    'Terima kasih',
  ])
})

it('leaves out the discount of a sale at full price, and marks a voided return', () => {
  const lines = writeReturn(
    { total: 250_000, refund_method: 'transfer', voided_at: '2026-12-26T05:20:00Z' },
    48,
  )
  expect(lines).toContain(`Lewat${'Transfer'.padStart(43)}`)
  expect(lines).toContain('DIBATALKAN')
  expect(lines.join('\n')).not.toContain('iskon')
})
