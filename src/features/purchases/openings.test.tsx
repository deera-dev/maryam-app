import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { fakeMasters } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const line = (id: string, detail: string, changes: Record<string, unknown> = {}) => ({
  id,
  code: `SA-2612-0001-${id}`,
  name: 'Wolfis',
  detail,
  unit: 'yard',
  quantity: 20,
  used: 0,
  unit_price: null,
  total_price: null,
  is_unpriced: true,
  ...changes,
})
const priced = { unit_price: 15_000, total_price: 300_000, is_unpriced: false }

const opening = {
  id: 'sa-1',
  kind: 'fabric',
  document_number: 'SA-2612-0001',
  supplier_id: null,
  supplier_name: null,
  purchased_on: '2026-12-20',
  payment: 'opening',
  cash_account_name: null,
  due_date: null,
  total_price: 300_000,
  note: 'Rak belakang',
  created_at: '2026-12-25T07:20:00Z',
  created_by_name: 'Rina',
  voided_at: null as string | null,
  voided_by_name: null,
  void_reason: null,
  can_void: true,
  can_price: true,
  can_correct: true,
  own_void_until: null,
  lines: [
    line('1', '1 Hitam'),
    line('2', '2 Putih'),
    line('3', '3 Merah'),
    line('4', '4 Biru', priced),
  ],
}

type Setup = { role?: StaffRole; changes?: Partial<typeof opening> }

function open(path: string, { role = 'fabric_warehouse', changes = {} }: Setup = {}) {
  const server = fakeMasters('fabrics', [], { roles: [role] })
  const row = {
    id: 'sa-1',
    document_number: 'SA-2612-0001',
    counted_on: '2026-12-20',
    names: 'Wolfis',
    lines: 4,
    unpriced: 3,
    total_price: 300_000,
    created_by_name: 'Rina',
    voided_at: null,
  }
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/get_purchase': ({ purchase_id }: { purchase_id: string }) => [
      purchase_id === 'sa-1' ? [{ ...opening, ...changes }] : [],
    ],
    'POST /rest/v1/rpc/save_opening_prices': () => [null, 204],
    'POST /rest/v1/rpc/correct_purchase': () => [null, 204],
    'POST /rest/v1/rpc/void_purchase': () => [null, 204],
    'POST /rest/v1/rpc/list_opening_materials': () => [
      [row, { ...row, id: 'sa-2', names: 'Voal', unpriced: 0, voided_at: '2026-12-21' }],
    ],
  })
  return { server, user: openApp(path) }
}

it('lists the opening stock, and tells where a price is missing', async () => {
  const { server, user } = open('/fabrics/openings')
  const list = await screen.findByRole('list', { name: 'Stok awal bahan' })
  expect(list).toHaveTextContent('Wolfis')
  expect(list).toHaveTextContent('4 baris')
  expect(within(list).getByText('3 harga belum diisi')).toBeVisible()
  expect(within(list).getByText('Dibatalkan')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Isi stok awal bahan' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: /^Filter/ }))
  await user.click(await screen.findByLabelText('Harga belum diisi'))
  await waitFor(() =>
    expect(server.lastBody('list_opening_materials')).toMatchObject({
      kind: 'fabric',
      only_unpriced: true,
    }),
  )
})

it('shows one opening without any payment, and voids it', async () => {
  const { server, user } = open('/purchases/sa-1')
  expect(await screen.findByText('Nilai yang sudah ada harganya')).toBeVisible()
  expect(screen.getByText('3 harga belum diisi')).toBeVisible()
  expect(screen.getAllByText(/Harga belum diisi/)).toHaveLength(3)
  expect(screen.queryByText('Bayar')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Stok awal bahan' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batalkan stok awal' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan stok awal' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(sheet.getByRole('button', { name: 'Batalkan stok awal' }))
  await waitFor(() =>
    expect(server.lastBody('void_purchase')).toMatchObject({ reason: 'Salah hitung' }),
  )
})

it('fills the prices found later, one price for the colors below it', async () => {
  const { server, user } = open('/purchases/sa-1')
  await user.click(await screen.findByRole('link', { name: 'Isi harga' }))
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi minimal satu harga.')).toBeVisible()
  await user.type(screen.getByLabelText('Wolfis · 1 Hitam'), '20000')
  expect(screen.getByLabelText('Wolfis · 3 Merah')).toHaveValue('Rp 20.000')
  await user.clear(screen.getByLabelText('Wolfis · 2 Putih'))
  await user.type(screen.getByLabelText('Wolfis · 2 Putih'), '21000')
  expect(screen.getByLabelText('Wolfis · 1 Hitam')).toHaveValue('Rp 20.000')
  await user.clear(screen.getByLabelText('Wolfis · 3 Merah'))
  const known = within(screen.getByRole('region', { name: 'Sudah ada harganya' }))
  expect(known.getByLabelText('Wolfis · 4 Biru')).toHaveValue('Rp 15.000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_opening_prices')).toMatchObject({
      purchase_id: 'sa-1',
      prices: [
        { lot_id: '1', unit_price: 20_000 },
        { lot_id: '2', unit_price: 21_000 },
      ],
    }),
  )
  expect(user.history.location.pathname).toBe('/purchases/sa-1')
})

it('keeps the prices away from someone who may not fill them', async () => {
  open('/purchases/sa-1/prices', { role: 'cutting', changes: { can_price: false } })
  expect(await screen.findByText(/^Belum ada izin/)).toBeVisible()
})

it('corrects an opening, leaving a price that is still unknown', async () => {
  const { server, user } = open('/purchases/sa-1')
  await user.click(await screen.findByRole('link', { name: 'Betulkan stok awal' }))
  const black = within(await screen.findByRole('group', { name: /1 Hitam/ }))
  expect(screen.queryByLabelText('Supplier')).not.toBeInTheDocument()
  await user.clear(black.getByLabelText('Jumlah (yard)'))
  await user.type(black.getByLabelText('Jumlah (yard)'), '12,5')
  await user.type(screen.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_purchase')).toMatchObject({
      purchase_id: 'sa-1',
      lines: [{ lot_id: '1', quantity: 12.5, unit_price: null, total_price: null }],
      reason: 'Salah hitung',
    }),
  )
})

it('says so when an opening does not exist', async () => {
  open('/purchases/nothing')
  expect(await screen.findByRole('heading', { name: /tidak ada/i })).toBeVisible()
})

it('lets finance read the supplies there were, without adding to them', async () => {
  open('/supplies/openings', { role: 'finance' })
  expect(await screen.findByRole('list', { name: 'Stok awal alat' })).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Isi stok awal alat' }),
  ).not.toBeInTheDocument()
})
