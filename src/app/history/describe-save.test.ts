import { expect, it } from 'vitest'
import { savedEntry, savedOnce } from '../../../tests/fake-history'
import { describeSave, reasonOf, titleOf } from './describe-save'
import type { Save } from './history-requests'

const names = {
  model: 'W-001-VCS',
  item: 'W-001-VCS 1 · Hitam Midi',
  color: '1 Hitam',
  size: 'Midi',
  dodi: 'Dodi',
  sari: 'Sari',
  slip1: 'NT-2612-0001',
  slip2: 'NT-2612-0002',
  salary: 'Rina Contoh',
  other: 'W-002-VCS',
}

function tell(entries: Save['entries'], changes: Partial<Save> = {}) {
  const told = describeSave(savedOnce({ entries, names, ...changes }))
  return {
    title: titleOf(told),
    page: told.page,
    lines: told.changes.flatMap(({ lines }) => lines),
  }
}

it('tells a sale with what was sold and where the money went', () => {
  const told = tell([
    savedEntry({
      source_table: 'sales',
      record_id: 'sale',
      document_number: 'ST-2612-0001',
      action: 'create',
      before_data: null,
      after_data: { total: 200000, payment_method: 'cash', subtotal: 200000 },
    }),
    savedEntry({
      source_table: 'sale_items',
      parent_id: 'sale',
      action: 'create',
      before_data: null,
      after_data: { product_item_id: 'item', quantity: 2, price: 100000 },
    }),
  ])
  expect(told.title).toBe('Penjualan ST-2612-0001')
  expect(told.page).toEqual({ to: '/sales/$saleId', params: { saleId: 'sale' } })
  expect(told.lines).toEqual([
    'Barang dijual: Cara bayar: Tunai · Total: Rp 200.000',
    'Barang ditambah: W-001-VCS 1 · Hitam Midi · 2 pcs · Rp 100.000 per pcs',
  ])
})

it('says which color and size of a cut was corrected', () => {
  const { title, lines } = tell([
    savedEntry({
      source_table: 'cutting_results',
      parent_id: 'model',
      before_data: { quantity: 7 },
      after_data: { quantity: 9 },
      first_data: { fabric_colorway_id: 'color', size_id: 'size', quantity: 7 },
    }),
  ])
  expect(title).toBe('Produk W-001-VCS')
  expect(lines).toEqual(['1 Hitam Midi, Jumlah: 7 pcs → 9 pcs'])
})

it('names everyone when one save is about many', () => {
  const slip = (id: string, worker: string) =>
    savedEntry({
      source_table: 'wage_payments',
      record_id: id,
      parent_id: worker,
      before_data: { paid_on: null },
      after_data: { paid_on: '2026-12-26' },
    })
  const told = tell([slip('slip1', 'dodi'), slip('slip2', 'sari')])
  expect(told.title).toBe('Nota upah NT-2612-0001, Dodi dan lainnya')
  expect(told.lines).toEqual([
    'Tanggal bayar: kosong → 26 Des 2026',
    'NT-2612-0002, Sari, Tanggal bayar: kosong → 26 Des 2026',
  ])
})

it('opens the salary of the person a staff advance belongs to', () => {
  const advance = savedEntry({
    source_table: 'cash_advance_movements',
    parent_id: 'salary',
    salary_staff_id: 'rina',
    action: 'void',
    before_data: { voided_at: null },
    after_data: { voided_at: '2026-12-26' },
  })
  const told = tell([advance])
  expect(told.title).toBe('Gaji staf Rina Contoh')
  expect(told.page).toMatchObject({ params: { staffId: 'rina' } })
  expect(tell([{ ...advance, salary_staff_id: null, parent_id: 'dodi' }])).toMatchObject({
    title: 'Kasbon Dodi',
    page: { params: { workerId: 'dodi' } },
  })
})

it('looks the person up where a record has no page of its own', () => {
  const told = tell([
    savedEntry({ source_table: 'pay_adjustments', parent_id: 'dodi', after_data: {} }),
  ])
  expect(told.page).toEqual({ to: '/pay-adjustments', search: { q: 'Dodi' } })
})

it('says a value is hidden without giving it', () => {
  const { lines } = tell([
    savedEntry({
      source_table: 'salary_components',
      parent_id: 'salary',
      salary_staff_id: 'rina',
      before_data: {},
      after_data: {},
      hidden_columns: ['amount'],
    }),
  ])
  expect(lines).toEqual(['Jumlah: diubah'])
})

it('says a sent order was taken back', () => {
  const { lines } = tell([
    savedEntry({
      source_table: 'sales_orders',
      before_data: { sent_at: '2026-12-26' },
      after_data: { sent_at: null },
    }),
  ])
  expect(lines).toEqual(['Dikirim: dibatalkan'])
})

it('never shows an id of something that is gone', () => {
  const gone = '8074235a-a022-4fef-9fd3-99917ee4c3fc'
  const { lines } = tell([
    savedEntry({
      source_table: 'fabrics',
      before_data: { supplier_id: gone },
      after_data: { supplier_id: null },
    }),
  ])
  expect(lines).toEqual(['Supplier: data lama → kosong'])
})

it.each<[string, Partial<Save['entries'][number]>, string | null, string]>([
  ['a new draft', { action: 'create', before_data: null }, null, 'Draf dimulai'],
  [
    'what was typed',
    {
      before_data: { note: '', rows: '[]' },
      after_data: { note: 'Dua rol', rows: '[1]' },
    },
    null,
    'Isian draf diubah: kosong → Dua rol',
  ],
  [
    'someone who went on',
    { before_data: { editing_by: null }, after_data: { editing_by: 'sari' } },
    null,
    'Draf dilanjutkan Sari',
  ],
  ['a saved draft', { action: 'delete' }, 'saved', 'Draf disimpan jadi data'],
  ['a draft thrown away', { action: 'delete' }, null, 'Draf dibuang'],
])('tells %s', (_case, changes, reason, line) => {
  const entry = savedEntry({ source_table: 'form_drafts', form_name: 'sale', ...changes })
  const told = tell([entry], { reason })
  expect(told).toMatchObject({ title: 'Draf Penjualan', lines: [line] })
  expect(reasonOf(savedOnce({ entries: [entry], reason }))).toBeNull()
})

it('has words for a table nobody described and a save without entries', () => {
  const unknown = savedEntry({ source_table: 'new_table' })
  expect(tell([unknown])).toMatchObject({ title: 'Data lain', page: null })
  expect(tell([])).toMatchObject({ title: 'Data lain', lines: [] })
})
