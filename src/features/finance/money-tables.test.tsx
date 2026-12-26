import { expect, it } from 'vitest'
import { openDebts } from '../../../tests/fake-debts'
import { openFinance } from '../../../tests/fake-finance'
import { tableShown } from '../../../tests/table-shown'

const lists: [string, () => unknown, Record<string, string>][] = [
  [
    'Tempo supplier',
    () => openDebts('/finance/debts'),
    {
      'Jatuh tempo': '15 Jan 2020',
      'Total (Rp)': '500.000',
      'Dibayar (Rp)': '200.000',
      'Sisa (Rp)': '300.000',
    },
  ],
  [
    'Kas',
    () => openFinance('/finance'),
    {
      Tanggal: '24 Des 2026',
      Nomor: 'BL-2612-0001',
      Akun: 'Rekening contoh',
      'Jumlah (Rp)': '-300.000',
      'Saldo akun (Rp)': '700.000',
    },
  ],
  [
    'Pindah dana',
    () => openFinance('/finance/transfers'),
    {
      Tanggal: '24 Des 2026',
      Nomor: 'KU-2612-0002',
      'Jumlah (Rp)': '100.000',
      'Biaya admin (Rp)': '6.500',
    },
  ],
]

it.each(lists)('compares money in a table: %s', async (name, open, shown) => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  open()
  const { headings, rows } = await tableShown(name)
  const cells = rows[0]?.cells ?? []
  expect(
    Object.fromEntries(cells.map((cell, place) => [headings[place + 1], cell])),
  ).toEqual(shown)
})
