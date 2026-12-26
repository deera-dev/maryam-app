import { expect, it } from 'vitest'
import { openFinishing } from '../../../tests/fake-finishing'
import { tableShown } from '../../../tests/table-shown'

const lists: [string, string, Record<string, string>][] = [
  [
    'Di finishing',
    '/finishing',
    {
      'Datang terakhir': '24 Des 2026',
      Datang: '20',
      'Masih di sini': '20',
      Diperbaiki: '0',
      Rusak: '0',
      'Masuk gudang': '0',
    },
  ],
  [
    'Hasil kerja',
    '/finishing/work',
    {
      Pekerja: 'F1 · Ani',
      'Tanggal dikerjakan': '24 Des 2026',
      'Dicatat oleh': 'Rina',
      Pcs: '5',
      'Upah (Rp)': '2.500',
    },
  ],
  [
    'Barang rusak',
    '/finishing/defects',
    {
      Penyebab: 'Jahitan lepas',
      'Dicatat oleh': 'Rina',
      'Tanggal ditemukan': '24 Des 2026',
      'Kartu jahit': 'KJ-2612-0001 · Budi',
      Pcs: '2',
    },
  ],
  [
    'Upah berjalan',
    '/finishing/workers',
    {
      'Terakhir kerja': '24 Des 2026',
      'Pcs dikerjakan': '5',
      'Belum dibayar (Rp)': '2.500',
    },
  ],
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
