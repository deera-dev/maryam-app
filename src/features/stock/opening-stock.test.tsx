import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openStock } from '../../../tests/fake-stock'

type User = ReturnType<typeof openStock>['user']

async function pickModel(user: User, code: string) {
  await user.click(await screen.findByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: new RegExp(code) }))
}

it('records what a location has of a cut model', async () => {
  const { server, user } = openStock('/stock/openings/new')
  await screen.findByRole('option', { name: 'Gudang barang jadi' })
  await user.selectOptions(screen.getByLabelText('Lokasi'), 'Gudang barang jadi')
  await pickModel(user, 'W-002-WLF')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlah barangnya.')).toBeVisible()
  const black = within(await screen.findByRole('group', { name: '1 · Hitam' }))
  await user.type(black.getByLabelText('Midi'), '5')
  await user.type(black.getByLabelText('Jumbo'), 'x')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/dengan angka, tanpa koma/)).toBeVisible()
  await user.clear(black.getByLabelText('Jumbo'))
  expect(screen.getByText('5 pcs')).toBeVisible()
  expect(screen.queryByLabelText('Warna')).not.toBeInTheDocument()
  expect(screen.queryByText('Kodenya belum ada di pilihan')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_opening_stock')).toMatchObject({
      location_id: 'warehouse',
      product_model_id: 'first',
      pieces: [{ colorway_id: 'black', size_id: 'midi', quantity: 5 }],
    }),
  )
  await waitFor(() =>
    expect(user.history.location.pathname).toMatch(/^\/stock\/openings\/[0-9a-f-]{36}$/),
  )
})

it('adds an old code, then picks its colors by hand', async () => {
  const { server, user } = openStock('/stock/openings/new', 'admin')
  await user.click(
    await screen.findByRole('link', { name: 'Kodenya belum ada di pilihan' }),
  )
  await screen.findByRole('option', { name: 'Wawan' })
  await screen.findByRole('option', { name: 'Wolfis' })
  await user.selectOptions(screen.getByLabelText('Tukang potong'), 'Wawan')
  await user.selectOptions(screen.getByLabelText('Bahan utama'), 'Wolfis')
  await user.type(screen.getByLabelText('Nomor'), 'W-124')
  await user.type(screen.getByLabelText('Tanggal potong'), '2026-09-01')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi angkanya saja, misal 124.')).toBeVisible()
  await user.clear(screen.getByLabelText('Nomor'))
  await user.type(screen.getByLabelText('Nomor'), '124')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_past_model')).toMatchObject({
      cutter_id: 'wawan',
      sequence_number: 124,
      main_fabric_id: 'wolfis',
      cut_on: '2026-09-01',
    }),
  )

  await pickModel(user, 'W-124-WLF')
  await screen.findByRole('option', { name: 'Hitam' })
  await user.selectOptions(screen.getByLabelText('Warna'), 'Hitam')
  const black = within(await screen.findByRole('group', { name: 'Hitam' }))
  await user.type(black.getByLabelText('Midi'), '2')
  await user.selectOptions(screen.getByLabelText('Tambah warna'), 'Putih')
  await user.click(screen.getByRole('button', { name: 'Keluarkan Putih' }))
  await user.selectOptions(screen.getByLabelText('Lokasi'), 'Toko 1')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_opening_stock')).toMatchObject({
      pieces: [{ color_id: 'black', size_id: 'midi', quantity: 2 }],
    }),
  )
})

it('lists opening stock, and takes one back with a reason', async () => {
  const { server, user } = openStock('/stock/openings')
  expect(await namesShown('Stok awal')).toEqual([
    'W-002-WLFGudang barang jadi · 25 Des 2026 14.20 · Rina9pcs',
  ])
  await user.click(screen.getByRole('link', { name: /W-002-WLF/ }))
  expect(await screen.findByText('Rak dua')).toBeVisible()
  expect(await namesShown('Jumlah barang')).toEqual([
    '1 · Hitam5 pcsMidi 5',
    '2 · Putih4 pcsMidi 3 · Jumbo 1',
  ])
  await user.click(screen.getByRole('button', { name: 'Batalkan stok awal' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan stok awal' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah lokasi')
  await user.click(sheet.getByRole('button', { name: 'Batalkan stok awal' }))
  expect(await screen.findByText(/Alasan: Salah lokasi/)).toBeVisible()
  expect(server.lastBody('void_opening_stock')).toEqual({
    stock_opening_id: 'opening',
    reason: 'Salah lokasi',
  })
})

it('tells the history of an opening', async () => {
  const { server, user } = openStock('/stock/openings/opening', 'finance')
  server.state.answers['POST /rest/v1/rpc/list_record_history'] = () => [
    [
      {
        id: 1,
        source_table: 'stock_openings',
        action: 'create',
        before_data: null,
        after_data: { product_model_id: 'first', location_id: 'store' },
        hidden_columns: [],
        names: { first: 'W-002-WLF', store: 'Toko 1' },
        staff_name: 'Rina',
        occurred_at: '2026-12-25T07:20:00Z',
        reason: null,
        permission_granted_by: null,
      },
    ],
  ]
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText('Stok awal dicatat')).toBeVisible()
  expect(screen.getByText('Lokasi: Toko 1')).toBeVisible()
})
