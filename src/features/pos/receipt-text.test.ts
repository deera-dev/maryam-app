import { expect, it } from 'vitest'
import { sampleSale } from '../../../tests/sample-sales'
import { writeSaleReceipt } from './receipt-text'
import type { Sale } from './sale-requests'

const shop = { name: 'Maryam Premium', whatsapp: '0812', footer: 'Terima kasih' }
const write = (sale: object, columns: number) =>
  writeSaleReceipt({ ...sampleSale(), ...sale } as unknown as Sale, shop, columns).map(
    ({ text }) => text,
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
