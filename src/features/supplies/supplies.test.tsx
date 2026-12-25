import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { today } from '@/shared/format'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { tableShown } from '../../../tests/table-shown'

const thread = () => ({
  id: 'white',
  name: 'Benang putih',
  code: 'BNG',
  unit: 'roll',
  minimum_quantity: 20.5,
  supply_type_id: 'thread',
  remaining: 12,
  type_name: 'Benang',
  last_price: 12_000,
  last_purchased_on: '2026-12-20',
  level: 'low',
  archived_at: null,
})
const purchase = {
  id: 'lot-1',
  purchase_id: 'bl-1',
  document_number: 'BL-2612-0001',
  supply_name: 'Benang putih',
  unit: 'roll',
  quantity: 120,
  supplier_name: 'Toko Kain',
  purchased_on: '2026-12-20',
  payment: 'credit',
  price_per_unit: 12_000,
  total_price: 1_440_000,
  voided_at: null as string | null,
}

function open(path: string, role: StaffRole = 'admin') {
  const server = fakeMasters('supplies', [thread()], { roles: [role] })
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'POST /rest/v1/rpc/get_supply_stock': () => [[{ remaining: 12, level: 'low' }]],
    'POST /rest/v1/rpc/list_supply_purchases': () => [
      [purchase, { ...purchase, id: 'lot-2', total_price: null, voided_at: 'x' }],
    ],
    'POST /rest/v1/rpc/get_last_supply_purchase': () => [
      [{ supplier_id: 'cotton', payment: 'cash', cash_account_id: 'bank' }],
    ],
    'POST /rest/v1/rpc/record_supply_purchase': () => ['BL-2612-0002'],
    'POST /rest/v1/rpc/get_purchase': () => [[]],
  })
  return { server, user: openApp(path) }
}

it('lists supplies with a warning when they run low', async () => {
  const { server, user } = open('/')
  const [link] = await screen.findAllByRole('link', { name: 'Alat dan sisanya' })
  if (link) await user.click(link)
  expect(await namesShown('Alat')).toEqual(['Benang putihBNG · Sisa 12 rollMenipis'])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Habis' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Benang' }))
  await waitFor(() =>
    expect(server.lastBody('list_supplies')).toMatchObject({
      only_levels: ['used_up'],
      only_type_ids: ['thread'],
    }),
  )
})

it('compares supplies and their purchases in a table', async () => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  const { user } = open('/supplies')
  const supplies = await tableShown('Alat')
  expect(supplies.rows[0]?.name).toContain('Menipis')
  expect(supplies.rows[0]?.cells).toEqual(['12 roll', '20,5', '12.000', '20 Des 2026'])
  await user.click(screen.getByRole('link', { name: 'Benang putih' }))
  const purchases = await tableShown('Pembelian alat')
  expect(purchases.rows[0]?.cells.slice(2)).toEqual(['120 roll', '12.000', '1.440.000'])
  expect(purchases.rows[1]?.name).toContain('Dibatalkan')
})

it('adds a supply without a minimum', async () => {
  const { server, user } = open('/supplies/new')
  await user.type(await screen.findByLabelText('Nama alat'), 'Kancing')
  await user.selectOptions(screen.getByLabelText('Jenis alat'), 'Benang')
  await user.selectOptions(screen.getByLabelText('Satuan'), 'Lusin')
  await user.type(screen.getByLabelText('Batas minimum (boleh kosong)'), 'dua')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Isi jumlahnya, misal 15,5/)).toBeVisible()
  await user.clear(screen.getByLabelText('Batas minimum (boleh kosong)'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_supply')).toMatchObject({
      name: 'Kancing',
      unit: 'dozen',
      supply_type_id: 'thread',
    }),
  )
  expect(server.lastBody('save_supply')).not.toHaveProperty('minimum_quantity')
})

it.each([
  ['supplies_code_key', 'Kode (boleh kosong)', /Kode ini sudah dipakai/],
  ['supplies_name_key', 'Nama alat', /nama ini sudah ada/],
])('says which part is taken: %s', async (constraint, field, text) => {
  const { server, user } = open('/supplies/white')
  server.refuseWith([{ code: '23505', message: `violates "${constraint}"` }, 409])
  await user.click(await screen.findByRole('tab', { name: 'Isi' }))
  expect(await screen.findByLabelText('Batas minimum (boleh kosong)')).toHaveValue('20,5')
  await user.type(screen.getByLabelText('Nama alat'), ' baru')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(screen.getByLabelText(field)).toHaveAccessibleDescription(text),
  )
})

it('shows finance what is left and what was bought, without the form', async () => {
  open('/supplies/white', 'finance')
  expect(await screen.findByText('Sisa 12 roll')).toBeVisible()
  expect(screen.getByText('Menipis')).toBeVisible()
  const [kept, voided] = await namesShown('Pembelian alat')
  expect(kept).toContain('Tempo · Rp 1.440.000')
  expect(voided).toContain('Dibatalkan')
  expect(screen.queryByRole('tab', { name: 'Isi' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Beli alat' })).not.toBeInTheDocument()
})

it('buys a supply, starting from the last purchase', async () => {
  const { server, user } = open('/supplies/buy')
  await user.click(await screen.findByRole('button', { name: 'Alat' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih alat' }))
  await user.click(await sheet.findByRole('button', { name: /Benang putih/ }))
  await waitFor(() => expect(screen.getByLabelText('Dibayar dari')).toHaveValue('bank'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi harganya.')).toBeVisible()
  await user.type(await screen.findByLabelText('Jumlah (roll)'), '120')
  await user.type(screen.getByLabelText('Total harga'), '1440000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_supply_purchase')).toMatchObject({
      supply_id: 'white',
      supplier_id: 'cotton',
      quantity: 120,
      total_price: 1_440_000,
      payment: 'cash',
      cash_account_id: 'bank',
      purchased_on: today(),
    }),
  )
  expect(user.history.location.pathname).toMatch(/^\/purchases\//)
})

it('lists every supply purchase, and narrows them', async () => {
  const { server, user } = open('/supplies/purchases')
  expect(await namesShown('Pembelian alat')).toHaveLength(2)
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.click(sheet.getByRole('checkbox', { name: 'Toko Kain' }))
  await waitFor(() =>
    expect(server.lastBody('list_supply_purchases')).toMatchObject({
      purchased_from: '2026-12-01',
      only_supplier_ids: ['cotton'],
    }),
  )
})
