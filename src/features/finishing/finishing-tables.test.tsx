import { expect, it } from 'vitest'
import { openFinishing } from '../../../tests/fake-finishing'
import { tableShown } from '../../../tests/table-shown'

const lists: [string, string, Record<string, string>][] = [
  [
    'Serah ke gudang',
    '/finishing/batches',
    {
      Tanggal: '25 Des 2026 14.20',
      'Tempat tujuan': 'Gudang barang jadi',
      'Dicatat oleh': 'Rina',
      Diserahkan: '8',
    },
  ],
]

it.each(lists)('compares rows in a table: %s', async (name, path, shown) => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  openFinishing(path)
  const { headings, rows } = await tableShown(name)
  const cells = rows[0]?.cells ?? []
  expect(
    Object.fromEntries(cells.map((cell, place) => [headings[place + 1], cell])),
  ).toEqual(shown)
})
