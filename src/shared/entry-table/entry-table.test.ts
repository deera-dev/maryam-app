import { describe, expect, it } from 'vitest'
import { createDirectory } from './directory'
import type { EntryColumn } from './entry-column'
import { changeCell, readRows, writeRows } from './entry-rows'
import { readPastedRows, splitCells } from './pasted-table'
import { tidyNumber } from './typed-numbers'

const columns: EntryColumn[] = [
  {
    id: 'fabric',
    label: 'Bahan',
    headings: ['kain'],
    kind: 'choice',
    directory: () => undefined,
    carriesDown: true,
  },
  {
    id: 'color',
    label: 'Warna',
    headings: [],
    kind: 'choice',
    directory: () => undefined,
  },
  { id: 'quantity', label: 'Jumlah', headings: ['qty'], kind: 'quantity' },
  { id: 'price', label: 'Harga per yard', headings: ['harga'], kind: 'money' },
]

describe('kept rows', () => {
  it('come back the way they were written', () => {
    const rows = [{ fabric: 'Wolfis', price: '20000' }, { fabric: 'Voal' }]
    expect(readRows(writeRows(rows))).toEqual([
      { fabric: 'Wolfis', price: '20000' },
      { fabric: 'Voal', price: '' },
    ])
  })

  it('are nothing at all when blank or unreadable', () => {
    expect(writeRows([{ fabric: ' ' }, {}])).toBe('')
    expect(readRows('')).toEqual([])
    expect(readRows('{"rows":1}')).toEqual([])
  })

  it('grow when a later row is filled in', () => {
    expect(changeCell([], 1, 'fabric', 'Voal')).toEqual([{}, { fabric: 'Voal' }])
  })
})

describe('numbers from a spreadsheet', () => {
  it.each([
    ['Rp 20.000', '20000'],
    ['Rp20,000.00', '20000'],
    ['1.250.000,00', '1250000'],
    ['020000', '20000'],
    ['20,5', '20,5'],
    ['1.000,000', '1.000,000'],
    ['dua', 'dua'],
    ['', ''],
  ])('reads the amount %s as %s', (typed, kept) => {
    expect(tidyNumber('money', typed)).toBe(kept)
  })

  it.each([
    ['45.5', '45,5'],
    ['45,50 yd', '45,50'],
    ['1.250,5', '1250,5'],
    ['1,250.75', '1250,75'],
    ['120 roll', '120'],
    ['1.250', '1,250'],
    ['x', 'x'],
  ])('reads the quantity %s as %s', (typed, kept) => {
    expect(tidyNumber('quantity', typed)).toBe(kept)
  })

  it.each([
    ['12 pcs', '12'],
    ['12.00', '12'],
    ['1.250', '1.250'],
    ['2,5', '2,5'],
  ])('reads the pieces %s as %s', (typed, kept) => {
    expect(tidyNumber('pieces', typed)).toBe(kept)
  })
})

describe('a pasted table', () => {
  it('is split into cells, also when a cell holds quotes or a line break', () => {
    expect(splitCells('a\tb\r\n"x ""y""\nz"\t\r\n\tc')).toEqual([
      ['a', 'b'],
      ['x "y" z', ''],
      ['', 'c'],
    ])
    expect(splitCells('\tb')).toEqual([['', 'b']])
  })

  it('follows its own headings, and leaves out columns it does not know', () => {
    const text = 'No\tWarna\tKain\tQty\tHarga\n1\tHitam\tWolfis\t20\tRp 20.000'
    expect(readPastedRows(text, columns, 2)).toEqual([
      { color: 'Hitam', fabric: 'Wolfis', quantity: '20', price: '20000' },
    ])
  })

  it('starts at the chosen column without headings', () => {
    expect(readPastedRows('20\t15000\n\t\n10\t', columns, 2)).toEqual([
      { quantity: '20', price: '15000' },
      { quantity: '10', price: '' },
    ])
  })

  it('repeats the name of a merged cell, but not in an empty line', () => {
    const text = 'Wolfis\tHitam\t20\t20000\n\tPutih\t10\t20000\n\t\t\t'
    expect(readPastedRows(text, columns).map(({ fabric }) => fabric)).toEqual([
      'Wolfis',
      'Wolfis',
    ])
  })
})

describe('a directory', () => {
  const directory = createDirectory([
    { id: 'wolfis', label: 'MJF 256 Wolfis', names: ['Wolfis', 'WLF'] },
    { id: 'motif', label: 'Wolfis Motif', names: ['Motif', 'WMT'] },
    { id: 'voal', label: 'Voal', names: ['Motif'] },
  ])

  it('finds a name however it is written', () => {
    expect(directory.find(' mjf-256  WOLFIS')?.id).toBe('wolfis')
    expect(directory.find('wlf')?.id).toBe('wolfis')
    expect(directory.find('mjf')).toBeUndefined()
  })

  it('does not guess between two', () => {
    expect(directory.find('motif')).toBeUndefined()
  })

  it('searches by any word', () => {
    expect(directory.search('wol').map(({ id }) => id)).toEqual(['wolfis', 'motif'])
    expect(directory.search('')).toHaveLength(3)
  })
})
