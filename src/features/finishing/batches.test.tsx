import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFinishing } from '../../../tests/fake-finishing'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'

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

it('lets the warehouse count what it receives', async () => {
  const { server, user } = openFinishing('/finishing/batches', 'distribution')
  expect(await namesShown('Serahan ke gudang')).toEqual([
    'W-002-WLFSF-2612-0001 · 8 pcs · Gudang barang jadi · 25 Des 2026 14.20 · RinaBelum diterima',
  ])
  expect(
    screen.queryByRole('link', { name: 'Serahkan ke gudang' }),
  ).not.toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: /SF-2612-0001/ }))
  await user.click(await screen.findByRole('link', { name: 'Terima dari finishing' }))
  await screen.findByRole('group', { name: '2 · Putih' })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Isi jumlah semua barangnya/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Semua sesuai' }))
  const white = within(screen.getByRole('group', { name: '2 · Putih' }))
  await user.clear(white.getByLabelText('Midi'))
  await user.type(white.getByLabelText('Midi'), '4')
  expect(await screen.findByText(/Tidak bisa lebih dari yang diserahkan/)).toBeVisible()
  await user.clear(white.getByLabelText('Midi'))
  await user.type(white.getByLabelText('Midi'), '2')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('receive_finishing_batch')).toMatchObject({
      finishing_batch_id: 'batch',
      received: [
        { product_item_id: 'black-midi', quantity: 5 },
        { product_item_id: 'white-midi', quantity: 2 },
      ],
    }),
  )
  const returned = within(
    await screen.findByRole('list', { name: 'Kembali ke finishing' }),
  )
  expect(returned.getByText('W-002-WLF, 2 · Putih, Midi')).toBeVisible()
  expect(returned.getByText('1 pcs')).toBeVisible()
  expect(screen.getByText(/^Diterima Tuti/)).toBeVisible()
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
