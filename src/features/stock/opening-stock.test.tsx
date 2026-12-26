import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openStock } from '../../../tests/fake-stock'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const savedSheet = (server: ReturnType<typeof openStock>['server']) =>
  server.lastBody('record_opening_stocks')

it('records several cut codes of a location at once', async () => {
  const { server, user } = openStock('/stock/openings/new')
  await screen.findByRole('option', { name: 'Gudang barang jadi' })
  await user.type(screen.getByLabelText('Kode model, baris 1'), 'w002')
  await user.click(await screen.findByRole('option', { name: /W-002-WLF/ }))
  await waitFor(() => expect(screen.getByLabelText('Midi, baris 1')).toHaveFocus())
  expect(screen.getByLabelText('Warna, baris 1')).toHaveValue('1 · Hitam')
  expect(screen.getByLabelText('Warna, baris 2')).toHaveValue('2 · Putih')
  expect(screen.getByLabelText('Jumbo, baris 2')).toBeDisabled()
  await user.keyboard('5')
  await user.type(screen.getByLabelText('Jumbo, baris 1'), 'x')
  await user.selectOptions(screen.getByLabelText('Lokasi'), 'Toko 1')
  expect(screen.getByText(/di lokasi itu sudah dicatat/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('1 baris perlu dibetulkan.')).toBeVisible()
  expect(screen.getByText(/dengan angka, tanpa koma/)).toBeVisible()

  await user.selectOptions(screen.getByLabelText('Lokasi'), 'Gudang barang jadi')
  await user.clear(screen.getByLabelText('Jumbo, baris 1'))
  await user.click(screen.getByLabelText('Kode model, baris 3'))
  await user.paste('W-3-WLF\tputih\t4\nW-003-WLF\tputih\t2\nw120wlf\tHitam\t0\t7')
  expect(screen.getByLabelText('Kode model, baris 5')).toHaveValue('W-120-WLF')
  expect(screen.getByText('18 pcs')).toBeVisible()
  expect(screen.getByText('3 kode')).toBeVisible()
  expect(screen.getByText(/1 baris belum diisi jumlahnya/)).toBeVisible()
  expect(screen.queryByText('Belum ada di daftar')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(savedSheet(server)).toMatchObject({
      location_id: 'warehouse',
      openings: [
        {
          product_model_id: 'first',
          pieces: [{ colorway_id: 'black', size_id: 'midi', quantity: 5 }],
        },
        {
          product_model_id: 'third',
          pieces: [{ colorway_id: 'white', size_id: 'midi', quantity: 6 }],
        },
        {
          product_model_id: 'old',
          pieces: [{ color_id: 'black-color', size_id: 'jumbo', quantity: 7 }],
        },
      ],
      past_models: [],
      new_colors: [],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/stock/openings'))
})

it('adds old codes and colors on the way', async () => {
  const { server, user } = openStock('/stock/openings/new', 'admin')
  await screen.findByRole('option', { name: 'Toko 1' })
  await user.selectOptions(screen.getByLabelText('Lokasi'), 'Toko 1')
  await user.click(screen.getByLabelText('Kode model, baris 1'))
  await user.paste(
    [
      'Kode\tWarna\tMidi\tJumbo',
      'W-124-WLF\tHitam\t2\t',
      '\tPink\t\t1',
      'W-125-WLF\tHitam\t3\t',
      'Z-1-WLF\tHitam\t3\t',
      'W-1-ABC\tHitam\t3\t',
    ].join('\n'),
  )
  expect(screen.getByText('Belum ada tukang potong berinisial Z.')).toBeVisible()
  expect(screen.getByText('Belum ada bahan dengan singkatan ABC.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus baris 5' }))
  await user.click(screen.getByRole('button', { name: 'Hapus baris 4' }))
  await user.click(screen.getByRole('button', { name: 'Daftarkan semuanya' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Lengkapi dulu tanggal potongnya.')).toBeVisible()
  await user.type(screen.getByLabelText('Tanggal potong W-124-WLF'), '2026-09-01')
  expect(screen.getByLabelText('Tanggal potong W-125-WLF')).toHaveValue('2026-09-01')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(savedSheet(server)).toBeDefined())
  const { past_models, new_colors, openings } = savedSheet(server) as {
    past_models: { id: string }[]
    new_colors: { id: string }[]
    openings: unknown[]
  }
  const cut = { cutter_id: 'wawan', main_fabric_id: 'wolfis', cut_on: '2026-09-01' }
  expect(past_models).toMatchObject([
    { ...cut, sequence_number: 124 },
    { ...cut, sequence_number: 125 },
  ])
  expect(new_colors).toMatchObject([{ name: 'Pink' }])
  expect(openings).toEqual([
    {
      product_model_id: past_models[0]?.id,
      pieces: [
        { color_id: 'black-color', size_id: 'midi', quantity: 2 },
        { color_id: new_colors[0]?.id, size_id: 'jumbo', quantity: 1 },
      ],
    },
    {
      product_model_id: past_models[1]?.id,
      pieces: [{ color_id: 'black-color', size_id: 'midi', quantity: 3 }],
    },
  ])
})

it('comes back from the form for a code of another shape', async () => {
  const { server, user } = openStock('/stock/openings/new', 'admin')
  await user.click(await screen.findByRole('link', { name: /bentuknya lain/ }))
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
  expect(await screen.findByLabelText('Kode model, baris 1')).toBeVisible()
})

it('starts with the code that sent someone here', async () => {
  openStock('/stock/openings/new?model=third')
  expect(await screen.findByLabelText('Kode model, baris 2')).toHaveValue('W-003-WLF')
  expect(screen.getByLabelText('Warna, baris 2')).toHaveValue('2 · Putih')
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
