import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFinishing } from '../../../tests/fake-finishing'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('hands over what finishing still has', async () => {
  const { server, user } = openFinishing('/finishing/batches/new')
  await waitFor(() =>
    expect(screen.getByLabelText('Tempat tujuan')).toHaveValue('warehouse'),
  )
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlah barangnya.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /20 pcs di finishing/ }))
  await user.click(sheet.getByRole('button', { name: 'Selesai, 1 dipilih' }))
  expect(server.lastBody('list_finishing_models')).toMatchObject({
    only_stages: ['at_finishing'],
  })
  const black = within(await screen.findByRole('group', { name: '1 · Hitam' }))
  await user.type(black.getByLabelText('Midi'), '13')
  expect(screen.getByText('Hanya ada 12')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Isi semua yang ada' }))
  expect(screen.getByText('20 pcs')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('hand_over_finished_goods')).toMatchObject({
      location_id: 'warehouse',
      pieces: [
        { product_item_id: 'black-midi', quantity: 12 },
        { product_item_id: 'white-midi', quantity: 8 },
      ],
    }),
  )
  await waitFor(() =>
    expect(user.history.location.pathname).toMatch(
      /^\/finishing\/batches\/[0-9a-f-]{36}$/,
    ),
  )
})

it('starts with everything of the codes that were picked, and keeps it editable', async () => {
  const { server, user } = openFinishing('/finishing/batches/new?models=first')
  await user.click(await screen.findByRole('button', { name: /^W-002-WLF/ }))
  const white = within(await screen.findByRole('group', { name: '2 · Putih' }))
  expect(white.getByLabelText('Midi')).toHaveValue('8')
  expect(screen.getByText('20 pcs')).toBeVisible()
  await user.clear(white.getByLabelText('Midi'))
  await user.type(white.getByLabelText('Midi'), '6')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('hand_over_finished_goods')).toMatchObject({
      location_id: 'warehouse',
      pieces: [
        { product_item_id: 'black-midi', quantity: 12 },
        { product_item_id: 'white-midi', quantity: 6 },
      ],
    }),
  )
})

it('puts a picked code back after it was taken out', async () => {
  const { user } = openFinishing('/finishing/batches/new?models=first')
  const open = async () =>
    user.click(await screen.findByRole('button', { name: /^W-002-WLF/ }))
  await open()
  await user.click(await screen.findByRole('button', { name: 'Keluarkan W-002-WLF' }))
  expect(screen.queryByRole('group', { name: '2 · Putih' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Tambahkan 1 kode yang dipilih' }))
  await open()
  const white = within(await screen.findByRole('group', { name: '2 · Putih' }))
  expect(white.getByLabelText('Midi')).toHaveValue('8')
})

it('lets the warehouse count what it receives', async () => {
  const { server, user } = openFinishing('/finishing/batches', 'distribution')
  expect(await namesShown('Serahan ke gudang')).toEqual([
    'W-002-WLFSF-2612-0001 · 8 pcs · Gudang barang jadi · 25 Des 2026 14.20 · RinaBelum diterimaTerima',
  ])
  expect(
    screen.queryByRole('link', { name: 'Serahkan ke gudang' }),
  ).not.toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Terima SF-2612-0001' }))
  const white = within(await screen.findByRole('group', { name: '2 · Putih' }))
  expect(white.getByLabelText('Midi')).toHaveValue('3')
  expect(screen.getByRole('button', { name: 'Semua sesuai' })).toBeVisible()
  await user.clear(white.getByLabelText('Midi'))
  await user.click(screen.getByRole('button', { name: 'Terima, 1 beda' }))
  expect(await screen.findByText(/Isi jumlah semua barangnya/)).toBeVisible()
  await user.type(white.getByLabelText('Midi'), '4')
  expect(await screen.findByText(/Tidak bisa lebih dari yang diserahkan/)).toBeVisible()
  await user.clear(white.getByLabelText('Midi'))
  await user.type(white.getByLabelText('Midi'), '2')
  expect(screen.getByRole('button', { name: /^W-002-WLF.*7$/ })).toHaveTextContent(
    'Diserahkan 8 · 1 beda',
  )
  await user.click(screen.getByRole('button', { name: 'Terima, 1 beda' }))
  await waitFor(() =>
    expect(server.lastBody('receive_finishing_batch')).toMatchObject({
      finishing_batch_id: 'batch',
      received: [
        { product_item_id: 'black-midi', quantity: 5 },
        { product_item_id: 'white-midi', quantity: 2 },
      ],
    }),
  )
  const { headings, rows } = await tableShown('Kembali ke finishing')
  expect(headings).toEqual(['Kode model', 'Warna', 'Ukuran', 'Pcs'])
  expect(rows).toEqual([{ name: 'W-002-WLF', cells: ['2 · Putih', 'Midi', '1'] }])
  expect(screen.getByText(/^Diterima Tuti/)).toBeVisible()
})

it('takes a batch that matches in one press, codes kept closed', async () => {
  const { server, state, user } = openFinishing(
    '/finishing/batches/batch/receive',
    'distribution',
    { otherCode: 'M-003-WLF' },
  )
  const first = await screen.findByRole('button', { name: /^W-002-WLF/ })
  expect(first).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('group', { name: '1 · Hitam' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /^M-003-WLF/ }))
  expect(screen.getByRole('group', { name: '2 · Putih' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Semua sesuai' }))
  await waitFor(() => expect(state.status).toBe('received'))
  expect(server.lastBody('receive_finishing_batch')).toMatchObject({
    received: [
      { product_item_id: 'black-midi', quantity: 5 },
      { product_item_id: 'white-midi', quantity: 3 },
    ],
  })
  expect(await screen.findByRole('link', { name: 'Kirim ke toko' })).toHaveAttribute(
    'href',
    '/deliveries/new?batch=batch',
  )
})

it('offers to ship only to those who may ship from there', async () => {
  openFinishing('/finishing/batches/batch', 'finishing', { status: 'received' })
  expect(await screen.findByText(/^Diterima Tuti/)).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Kirim ke toko' })).not.toBeInTheDocument()
})

it('receives from the table too, and only where someone receives', async () => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  openFinishing('/finishing/batches', 'distribution')
  expect(await screen.findByRole('link', { name: 'Terima SF-2612-0001' })).toBeVisible()
  cleanup()
  openFinishing('/finishing/batches', 'finishing')
  await screen.findByRole('table', { name: 'Serahan ke gudang' })
  expect(screen.queryByRole('link', { name: /^Terima SF/ })).not.toBeInTheDocument()
})

it('takes back goods that were handed over by mistake', async () => {
  const { server, user } = openFinishing('/finishing/batches/batch')
  expect(await screen.findByText('Ke Gudang barang jadi')).toBeVisible()
  expect(screen.getByText('Dua karung')).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Terima dari finishing' }),
  ).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Batalkan serahan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan serahan' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(sheet.getByRole('button', { name: 'Batalkan serahan' }))
  expect(await screen.findByText(/Alasan: Salah hitung/)).toBeVisible()
  expect(server.lastBody('void_finishing_batch')).toMatchObject({
    reason: 'Salah hitung',
  })
})

it('does not receive the same goods twice', async () => {
  openFinishing('/finishing/batches/batch/receive', 'distribution', { status: 'voided' })
  expect(await screen.findByText(/sudah diterima atau dibatalkan/)).toBeVisible()
})

it('says so when a batch is not there', async () => {
  const { server } = openFinishing('/')
  server.state.answers['POST /rest/v1/rpc/get_finishing_batch'] = () => [[]]
  openFinishing('/finishing/batches/gone').server.state.answers[
    'POST /rest/v1/rpc/get_finishing_batch'
  ] = () => [[]]
  expect(await screen.findByText('Data ini tidak ada')).toBeVisible()
})
