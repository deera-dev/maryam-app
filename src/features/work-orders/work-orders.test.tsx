import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { today } from '@/shared/format'
import { namesShown } from '../../../tests/fake-masters'
import { openWorkOrders } from '../../../tests/fake-work-orders'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

afterEach(() => vi.restoreAllMocks())

type User = ReturnType<typeof openWorkOrders>['user']

async function pickFabric(user: User, name: string, label: string) {
  await user.click(await screen.findByRole('button', { name: label }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih bahan' }))
  await user.click(await sheet.findByRole('button', { name: new RegExp(name) }))
}

it('lists the orders still to cut, with their changes, and filters them', async () => {
  const { server, user } = openWorkOrders('/cutting/orders')
  expect(await namesShown('Kartu WO')).toEqual([
    'W-004-WOLWolfis · Wawan · POLA-7 · 24 Des 2026 · Ada perubahanBelum dipotong',
    'W-003-PURWolfis · Wawan · POLA-7 · 24 Des 2026Sudah dipotong',
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  for (const name of ['Belum dipotong', 'Wawan', 'Puring', 'Midi', 'Ada perubahan']) {
    await user.click(await sheet.findByRole('checkbox', { name }))
  }
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await waitFor(() =>
    expect(server.lastBody('list_work_orders')).toMatchObject({
      sort: 'uncut_first',
      only_statuses: ['uncut'],
      only_cutter_ids: ['wawan'],
      only_fabric_ids: ['puring'],
      only_size_ids: ['midi'],
      only_changed: true,
      ordered_from: '2026-12-01',
    }),
  )
})

it('makes an order with the sizes of the last one, then goes to its print', async () => {
  const { server, user } = openWorkOrders('/cutting/orders/new')
  expect(await screen.findByRole('checkbox', { name: 'Midi' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'Jumbo' })).not.toBeChecked()
  await waitFor(() =>
    expect(screen.getByLabelText('Tukang potong')).toHaveDisplayValue('Wawan'),
  )
  expect(screen.getByText('Pilih tukang potong dan kainnya dulu.')).toBeVisible()
  await pickFabric(user, 'Wolfis', 'Bahan utama')
  expect(await screen.findByText('W-005-WOL')).toBeVisible()
  await pickFabric(user, 'Puring', 'Tambah kain kombinasi')
  const combinations = await screen.findByRole('list', { name: 'Kain kombinasi' })
  expect(await within(combinations).findByText('Puring')).toBeVisible()
  await user.type(screen.getByLabelText('Kode pola (boleh kosong)'), 'pola-9')
  await user.click(screen.getByRole('radio', { name: 'Ada perubahan' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tulis apa yang berubah.')).toBeVisible()
  await user.type(screen.getByLabelText('Perubahannya'), 'Kerah lebih lebar')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_work_order')).toMatchObject({
      ordered_on: today(),
      cutter_id: 'wawan',
      main_fabric_id: 'wolfis',
      combination_fabric_ids: ['puring'],
      size_ids: ['midi'],
      pattern_code: 'POLA-9',
      change_note: 'Kerah lebih lebar',
      photo_path: '',
    }),
  )
  await waitFor(() =>
    expect(user.history.location.pathname).toMatch(/^\/print\/work-orders\//),
  )
})

it('asks for a size and can drop a combination fabric', async () => {
  const { user } = openWorkOrders('/cutting/orders/first/edit')
  await user.click(await screen.findByRole('checkbox', { name: 'Midi' }))
  await user.click(await screen.findByRole('button', { name: 'Keluarkan Puring' }))
  expect(screen.queryByRole('list', { name: 'Kain kombinasi' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih minimal satu ukuran.')).toBeVisible()
})

it('changes an order that is not cut yet, and returns to it', async () => {
  const { server, user } = openWorkOrders('/cutting/orders/first/edit')
  await user.click(await screen.findByRole('radio', { name: 'Ikut sampel' }))
  await user.type(screen.getByLabelText('Singkatan (boleh kosong)'), 'vcs')
  expect(await screen.findByText('W-005-VCS')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_work_order')).toMatchObject({
      work_order_id: 'first',
      change_note: '',
      short_code: 'VCS',
      pattern_code: 'POLA-7',
    }),
  )
  await waitFor(() =>
    expect(user.history.location.pathname).toBe('/cutting/orders/first'),
  )
})

it('starts a new order from one that looks like it', async () => {
  const { server, user } = openWorkOrders('/cutting/orders/first')
  await user.click(await screen.findByRole('link', { name: 'Bikin WO yang mirip' }))
  expect(await screen.findByLabelText('Kode pola (boleh kosong)')).toHaveValue('POLA-7')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_work_order')).toMatchObject({
      ordered_on: today(),
      combination_fabric_ids: ['puring'],
      change_note: 'Lengan 2 cm lebih pendek',
    }),
  )
  expect(server.lastBody('save_work_order')).not.toHaveProperty('work_order_id', 'first')
})

it('voids an order, after which nothing about it can change', async () => {
  const { server, user } = openWorkOrders('/cutting/orders/first')
  await user.click(await screen.findByRole('button', { name: 'Batalkan WO' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan WO' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Batal produksi')
  await user.click(sheet.getByRole('button', { name: 'Batalkan WO' }))
  expect(await screen.findByText(/Alasan: Batal produksi/)).toBeVisible()
  expect(server.lastBody('void_work_order')).toEqual({
    work_order_id: 'first',
    reason: 'Batal produksi',
  })
  for (const name of ['Isi hasil potong', 'Cetak kartu', 'Ubah WO']) {
    expect(screen.queryByRole('link', { name })).not.toBeInTheDocument()
  }
  user.history.push('/cutting/orders/first/edit')
  expect(await screen.findByText('WO ini sudah dibatalkan.')).toBeVisible()
})

it('keeps a cut order as it was, and points to its product', async () => {
  const { user } = openWorkOrders('/cutting/orders/first', {
    order: { status: 'cut', product_model_id: 'model' },
  })
  expect(await screen.findByRole('link', { name: 'Lihat hasil potong' })).toHaveAttribute(
    'href',
    '/products/model',
  )
  expect(screen.queryByRole('link', { name: 'Ubah WO' })).not.toBeInTheDocument()
  user.history.push('/cutting/orders/first/edit')
  expect(await screen.findByText(/WO ini sudah dipotong/)).toBeVisible()
  user.history.push('/cutting/orders/first/cut')
  expect(await screen.findByText(/WO ini sudah dipotong/)).toBeVisible()
})

it('lets the sewing room read an order without changing it', async () => {
  openWorkOrders('/cutting/orders/first', { role: 'sewing' })
  expect(await screen.findByText('Lengan 2 cm lebih pendek')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Cetak kartu' })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Isi hasil potong' })).not.toBeInTheDocument()
})

it('says so when an order is not there', async () => {
  openWorkOrders('/cutting/orders/gone', { order: null })
  expect(await screen.findByRole('link', { name: 'Kartu WO' })).toBeVisible()
})
