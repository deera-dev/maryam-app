import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeStaffScreen, sampleStaff, storeId } from '../../../tests/fake-staff'
import { openApp } from '../../../tests/fake-supabase'
import { describeEntry, describeGroup, type HistoryEntry } from './describe-history'

function entry(changes: Partial<HistoryEntry>): HistoryEntry {
  return {
    id: 1,
    source_table: 'fabrics',
    action: 'update',
    before_data: {},
    after_data: {},
    hidden_columns: [],
    names: {},
    staff_name: 'Rina',
    occurred_at: '2026-12-24T07:20:00Z',
    reason: null,
    permission_granted_by: null,
    ...changes,
  }
}

const tables = {
  fabrics: {
    added: 'Bahan dicatat',
    removed: 'Bahan dihapus',
    columns: {
      name: { label: 'Nama' },
      price: { label: 'Harga', show: (value: unknown) => `Rp ${value}` },
      supplier_id: { label: 'Supplier' },
      is_sold_out: { label: 'Habis' },
      checked_at: { label: 'Sudah dicek', labelOnly: true },
    },
  },
}

it.each<[string, Partial<HistoryEntry>, string[]]>([
  [
    'a change with the value before and after',
    { before_data: { price: 100 }, after_data: { price: 200 } },
    ['Harga: Rp 100 → Rp 200'],
  ],
  [
    'linked records by name, and empty and yes-or-no values in words',
    {
      before_data: { supplier_id: null, is_sold_out: false },
      after_data: { supplier_id: 's1', is_sold_out: true },
      names: { s1: 'Toko Kain' },
    },
    ['Supplier: kosong → Toko Kain', 'Habis: Tidak → Ya'],
  ],
  [
    'secret columns without their values',
    { hidden_columns: ['price', 'unit_cost'] },
    ['Harga: diubah', 'Data rahasia: diubah'],
  ],
  [
    'a column without a label, never its technical name',
    { before_data: { internal_flag: 1 }, after_data: { internal_flag: 2 } },
    ['Data lain diubah'],
  ],
  [
    'a moment that only needs its name',
    {
      before_data: { checked_at: null },
      after_data: { checked_at: '2026-12-24T07:20:00Z' },
    },
    ['Sudah dicek'],
  ],
  [
    'archiving',
    {
      action: 'archive',
      before_data: { archived_at: null },
      after_data: { archived_at: '2026-12-24' },
    },
    ['Diarsipkan'],
  ],
  [
    'a new record with its values',
    { action: 'create', before_data: null, after_data: { id: 'x', name: 'Wolfis' } },
    ['Bahan dicatat', 'Nama: Wolfis'],
  ],
  [
    'a removed record',
    { action: 'delete', before_data: { name: 'Wolfis' }, after_data: null },
    ['Bahan dihapus', 'Nama: Wolfis'],
  ],
  ['a table nobody described', { source_table: 'other' }, ['Data lain diubah']],
])('describes %s', (_case, changes, lines) => {
  expect(describeEntry(entry(changes), tables)).toEqual(lines)
})

it('tells the history of staff in plain sentences, one item per save', async () => {
  const together = { occurred_at: '2026-12-24T07:20:00Z', reason: 'Pindah toko' }
  fakeStaffScreen(
    [sampleStaff()],
    [
      entry({
        ...together,
        id: 5,
        source_table: 'staff_locations',
        before_data: null,
        after_data: { location_id: storeId },
        names: { [storeId]: 'Toko 1' },
      }),
      entry({
        ...together,
        id: 4,
        source_table: 'staff_brand_roles',
        before_data: { role: 'cashier' },
        after_data: null,
      }),
      entry({
        id: 3,
        source_table: 'staff',
        before_data: { status: 'pending' },
        after_data: { status: 'active' },
        staff_name: 'Om',
        permission_granted_by: 'Owner',
        occurred_at: '2026-12-23T18:05:00Z',
      }),
      entry({
        id: 2,
        source_table: 'company_owners',
        before_data: null,
        after_data: {},
        staff_name: null,
        occurred_at: '2026-12-23T18:00:00Z',
      }),
    ],
  )
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  const panel = within(await screen.findByRole('tabpanel', { name: 'Riwayat' }))
  const items = (await panel.findAllByRole('listitem')).map((item) => item.textContent)
  expect(items).toEqual([
    'Toko ditambah: Toko 1Peran dicabut: KasirAlasan: Pindah tokooleh Rina, 24 Des 2026 14.20',
    'Status: Menunggu → Aktifoleh Om, 24 Des 2026 01.05, izin dari Owner',
    'Dijadikan owneroleh aplikasi, 24 Des 2026 01.00',
  ])
})

it('says when a record has no history yet', async () => {
  fakeStaffScreen([sampleStaff()])
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText('Belum ada riwayat.')).toBeVisible()
})

it('says once that a hidden amount changed, however many rows one save touched', () => {
  const hidden = ['price', 'unit_price']
  const quiet = { ...tables, fabrics: { ...tables.fabrics, quiet: ['unit_price'] } }
  const group = [1, 2, 3].map((id) => entry({ id, hidden_columns: hidden }))
  expect(describeGroup(group, quiet).map(({ line }) => line)).toEqual(['Harga: diubah'])
  const renamed = { before_data: { name: 'A' }, after_data: { name: 'B' } }
  const names = [1, 2].map((id) => entry({ id, ...renamed }))
  expect(describeGroup(names, quiet)).toHaveLength(2)
})
