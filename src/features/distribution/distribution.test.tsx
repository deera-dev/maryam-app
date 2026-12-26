import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { openDeliveries } from '../../../tests/fake-deliveries'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('sends goods that the origin has', async () => {
  const { server, user } = openDeliveries('/deliveries/new', 'distribution')
  expect(await screen.findByText(/Pilih lokasi asalnya dulu/)).toBeVisible()
  await screen.findAllByRole('option', { name: 'Gudang barang jadi' })
  await user.selectOptions(screen.getByLabelText('Dari'), 'Gudang barang jadi')
  await user.selectOptions(screen.getByLabelText('Ke'), 'Toko 1')
  await user.click(screen.getByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF/ }))
  await user.click(sheet.getByRole('button', { name: 'Selesai, 1 dipilih' }))
  expect(server.lastBody('list_stock_models')).toMatchObject({ in_stock_at: 'warehouse' })

  const black = within(await screen.findByRole('group', { name: '1 · Hitam' }))
  expect(black.queryByLabelText('Jumbo')).not.toBeInTheDocument()
  expect(black.getByText('Ada 5')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlah barangnya.')).toBeVisible()
  await user.type(black.getByLabelText('Midi'), '6')
  expect(screen.getByText('Hanya ada 5')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Isi semua yang ada' }))
  expect(screen.getByText('8 pcs')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('send_goods')).toMatchObject({
      from_location_id: 'warehouse',
      to_location_id: 'store',
      pieces: [
        { product_item_id: 'black-midi', quantity: 5 },
        { product_item_id: 'white-midi', quantity: 3 },
      ],
    }),
  )
  await waitFor(() =>
    expect(user.history.location.pathname).toMatch(/^\/deliveries\/[0-9a-f-]{36}$/),
  )
})

it('takes a model out of a delivery again', async () => {
  const { user } = openDeliveries('/deliveries/new', 'cashier')
  await screen.findByLabelText('Dari')
  const origin = screen.getByLabelText('Dari')
  await within(origin).findByRole('option', { name: 'Toko 1' })
  expect(
    within(origin).queryByRole('option', { name: 'Gudang barang jadi' }),
  ).not.toBeInTheDocument()
  expect(origin).toHaveValue('store')
  await user.click(screen.getByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF/ }))
  await user.click(sheet.getByRole('button', { name: 'Selesai, 1 dipilih' }))
  await user.click(await screen.findByRole('button', { name: 'Keluarkan W-002-WLF' }))
  expect(screen.queryByRole('group', { name: '1 · Hitam' })).not.toBeInTheDocument()
})

it('receives goods, with a reason for what is missing', async () => {
  const { server, user } = openDeliveries('/deliveries', 'cashier')
  expect(await namesShown('Surat jalan')).toEqual([
    'Gudang barang jadi ke Toko 1SJ-2612-0001 · 8 pcs · 25 Des 2026 14.20 · RinaDikirimTerima',
  ])
  await user.click(screen.getByRole('link', { name: 'Terima SJ-2612-0001' }))

  const white = within(await screen.findByRole('group', { name: '2 · Putih' }))
  expect(screen.getByRole('button', { name: 'Semua sesuai' })).toBeVisible()
  expect(screen.queryByText('Selisih')).not.toBeInTheDocument()
  await user.clear(white.getByLabelText('Midi'))
  await user.click(screen.getByRole('button', { name: 'Terima, 1 beda' }))
  expect(await screen.findByText(/Isi jumlah semua barangnya/)).toBeVisible()
  await user.type(white.getByLabelText('Midi'), '1')
  expect(screen.getByText('Dikirim 3, diterima 1')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Terima, 1 beda' }))
  expect(await screen.findByText('Pilih alasan untuk setiap selisih.')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Alasan'), 'Lainnya')
  expect(await screen.findByText('Tulis alasannya kalau memilih Lainnya.')).toBeVisible()
  await user.type(screen.getByLabelText('Tulis alasannya'), 'Basah')
  await user.click(screen.getByRole('button', { name: 'Terima, 1 beda' }))
  await waitFor(() =>
    expect(server.lastBody('receive_goods')).toMatchObject({
      delivery_note_id: 'delivery',
      received: [
        { product_item_id: 'black-midi', quantity: 5, reason: null, note: null },
        { product_item_id: 'white-midi', quantity: 1, reason: 'other', note: 'Basah' },
      ],
    }),
  )
  expect(await screen.findByText(/^Diterima Tuti/)).toBeVisible()
  expect(screen.getByText('Menunggu admin')).toBeVisible()
})

it('lets an admin settle every difference', async () => {
  const { server, user } = openDeliveries('/deliveries/delivery', 'admin', {
    status: 'difference',
    received: [6, 1],
  })
  const differences = within(await screen.findByRole('table', { name: 'Selisih' }))
  const { headings, rows } = await tableShown('Selisih')
  expect(headings.slice(1)).toEqual(['Alasan', 'Warna', 'Ukuran', 'Dikirim', 'Diterima'])
  expect(rows[1]?.cells).toEqual(['Hilang', '2 · Putih', 'Midi', '3', '1'])
  await user.click(
    differences.getByRole('button', { name: 'Ambil dari stok Gudang barang jadi' }),
  )
  expect(await differences.findByText('Diambil dari stok pengirim, Sari')).toBeVisible()
  await user.click(differences.getByRole('button', { name: 'Memang tidak ada' }))
  expect(await differences.findByText('Dicatat tidak ada, Sari')).toBeVisible()
  expect(server.lastBody('settle_delivery_difference')).toEqual({
    delivery_note_id: 'delivery',
    product_item_id: 'white-midi',
    settlement: 'accepted',
  })
})

it('calls goods back while they are on their way', async () => {
  const { server, user } = openDeliveries('/deliveries/delivery', 'distribution')
  await user.click(await screen.findByRole('button', { name: 'Batalkan kiriman' }))
  expect(screen.queryByRole('link', { name: 'Terima kiriman' })).not.toBeInTheDocument()
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan kiriman' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Mobilnya mogok')
  await user.click(sheet.getByRole('button', { name: 'Batalkan kiriman' }))
  expect(await screen.findByText(/Alasan: Mobilnya mogok/)).toBeVisible()
  expect(server.lastBody('void_delivery')).toMatchObject({ reason: 'Mobilnya mogok' })
  expect(
    screen.queryByRole('link', { name: 'Cetak surat jalan' }),
  ).not.toBeInTheDocument()
})

it('prints a delivery note with the brand and the period of each code', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
  const { user } = openDeliveries('/print/deliveries/delivery', 'distribution')
  const sheet = within(await screen.findByRole('article', { name: 'SJ-2612-0001' }))
  expect(sheet.getByText('W-002-WLF · 27')).toBeVisible()
  expect(sheet.getByText('1 · Hitam: Midi 5')).toBeVisible()
  expect(sheet.getByText('Blok F')).toBeVisible()
  expect(sheet.getByText('Terima kasih')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Cetak' }))
  expect(print).toHaveBeenCalled()
})

it('does not open a closed delivery for receiving', async () => {
  openDeliveries('/deliveries/delivery/receive', 'cashier', { status: 'voided' })
  expect(await screen.findByText(/Kiriman ini sudah ditutup/)).toBeVisible()
})

it('tells the history of a delivery', async () => {
  const { server, user } = openDeliveries('/deliveries/delivery', 'finance')
  server.state.answers['POST /rest/v1/rpc/list_record_history'] = () => [
    [
      {
        id: 1,
        source_table: 'delivery_note_items',
        action: 'create',
        before_data: null,
        after_data: { product_item_id: 'black', sent_quantity: 5 },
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
  expect(await screen.findByText('Jumlah: 5 pcs')).toBeVisible()
})

it('tells a cashier without a store what to do', async () => {
  const { server } = openDeliveries('/deliveries/new', 'cashier')
  server.state.answers['GET /rest/v1/staff_locations'] = () => [[]]
  expect(await screen.findByText(/Belum ada lokasi untuk akun ini/)).toBeVisible()
})

it('sorts deliveries by pieces', async () => {
  const { server, user } = openDeliveries('/deliveries', 'distribution')
  await namesShown('Surat jalan')
  await user.click(screen.getByRole('button', { name: 'Urutkan: Terbaru' }))
  await user.click(await screen.findByRole('button', { name: 'Pcs terbanyak' }))
  await waitFor(() =>
    expect(server.lastBody('list_delivery_notes')).toMatchObject({ sort: 'quantity' }),
  )
})
