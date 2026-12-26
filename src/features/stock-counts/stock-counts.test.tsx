import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openCounts } from '../../../tests/fake-stock-counts'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('lists counts, and a cashier starts one in their own store', async () => {
  const { server, user } = openCounts('/stock/counts', 'cashier')
  expect(await namesShown('Stok opname')).toEqual([
    'Gudang barang jadiSO-2612-0001 · 25 Des 2026 14.20 · Rina · 1 kode modelBerjalan',
    'Toko 1SO-2611-0004 · 25 Des 2026 14.20 · Rina · 12 kode model5selisih',
  ])
  await user.click(screen.getByRole('link', { name: 'Mulai opname' }))
  await screen.findByRole('option', { name: 'Toko 1' })
  expect(
    screen.queryByRole('option', { name: 'Gudang barang jadi' }),
  ).not.toBeInTheDocument()
  await user.selectOptions(screen.getByLabelText('Lokasi'), 'Toko 1')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('start_stock_count')).toMatchObject({
      location_id: 'store',
      note: '',
    }),
  )
  await waitFor(() =>
    expect(user.history.location.pathname).toMatch(/^\/stock\/counts\/[0-9a-f-]{36}$/),
  )
})

it('counts a model without telling what is recorded', async () => {
  const { server, user } = openCounts('/stock/counts/models/new?count=count')
  expect(await screen.findByText('Gudang barang jadi · SO-2612-0001')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF/ }))
  const black = within(await screen.findByRole('group', { name: '1 · Hitam' }))
  expect(black.getByLabelText('Midi')).toHaveValue('4')
  await user.clear(black.getByLabelText('Midi'))
  await user.type(black.getByLabelText('Midi'), 'x')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlahnya dengan angka, tanpa koma.')).toBeVisible()
  await user.clear(black.getByLabelText('Midi'))
  await user.click(screen.getByRole('button', { name: 'Isi 0 untuk yang kosong' }))
  expect(screen.getByText('3 pcs')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_counted_model')).toMatchObject({
      stock_count_id: 'count',
      product_model_id: 'first',
      pieces: expect.arrayContaining([
        { product_item_id: 'black-midi', quantity: 0 },
        { product_item_id: 'white-midi', quantity: 3 },
      ]),
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/stock/counts/count'))
})

it('sends a code that was never opened to opening stock', async () => {
  openCounts('/stock/counts/models/new?count=count&model=old')
  expect(await screen.findByText(/belum pernah dicatat/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Catat stok awal' })).toHaveAttribute(
    'href',
    '/stock/openings/new?model=old',
  )
})

it('finishes a count with a reason for every difference, then takes it back', async () => {
  const { server, user } = openCounts('/stock/counts/count')
  expect(await screen.findAllByText('Selisih 3 pcs')).toHaveLength(2)
  const { headings, rows } = await tableShown('Selisih')
  expect(headings).toEqual(['Kode model', 'Warna', 'Ukuran', 'Tercatat', 'Dihitung'])
  expect(rows[0]?.cells).toEqual(['1 · Hitam', 'Midi', '5', '4'])
  await user.click(screen.getByRole('link', { name: 'Selesaikan opname' }))

  const midi = within(
    await screen.findByRole('group', { name: 'W-002-WLF, 1 · Hitam, Midi' }),
  )
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih alasan untuk setiap selisih.')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Alasan untuk semua'), 'Hilang')
  await user.selectOptions(midi.getByLabelText('Alasan'), 'Lainnya')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tulis alasannya kalau memilih Lainnya.')).toBeVisible()
  await user.type(midi.getByLabelText('Tulis alasannya'), 'Dipakai foto')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('finish_stock_count')).toMatchObject({
      stock_count_id: 'count',
      reasons: [
        { product_item_id: 'black-midi', reason: 'other', note: 'Dipakai foto' },
        { product_item_id: 'black-jumbo', reason: 'lost', note: '' },
      ],
    }),
  )
  expect(await screen.findByText(/^Diselesaikan Sari/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batalkan opname' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan opname' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Dihitung dua kali')
  await user.click(sheet.getByRole('button', { name: 'Batalkan opname' }))
  expect(await screen.findByText(/Alasan: Dihitung dua kali/)).toBeVisible()
})

it('lets the warehouse recount or take out a model, not finish', async () => {
  const { server, user } = openCounts('/stock/counts/count', 'distribution')
  expect(await screen.findByText(/Admin yang menyelesaikan/)).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Selesaikan opname' }),
  ).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Hitung ulang W-002-WLF' })).toHaveAttribute(
    'href',
    '/stock/counts/models/new?count=count&model=first',
  )
  await user.click(screen.getByRole('button', { name: 'Keluarkan W-002-WLF' }))
  expect(await screen.findByText('Belum ada kode model yang dihitung.')).toBeVisible()
  expect(server.lastBody('remove_counted_model')).toEqual({
    stock_count_id: 'count',
    product_model_id: 'first',
  })
})

it('tells the history of a count', async () => {
  const { server, user } = openCounts('/stock/counts/count')
  server.state.answers['POST /rest/v1/rpc/list_record_history'] = () => [
    [
      {
        id: 1,
        source_table: 'stock_count_items',
        action: 'create',
        before_data: null,
        after_data: { product_item_id: 'black', system_quantity: 5, counted_quantity: 4 },
        hidden_columns: [],
        names: { black: 'W-002-WLF 1 · Hitam Midi' },
        staff_name: 'Rina',
        occurred_at: '2026-12-25T07:20:00Z',
        reason: null,
        permission_granted_by: null,
      },
    ],
  ]
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText('Barang dihitung')).toBeVisible()
  expect(screen.getByText('Barang: W-002-WLF 1 · Hitam Midi')).toBeVisible()
  expect(screen.getByText('Dihitung: 4 pcs')).toBeVisible()
})
