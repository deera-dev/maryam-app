import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import {
  listedCard,
  openHandIns,
  pickSewer,
  typeNumber,
  waitingCard,
} from '../../../../tests/fake-hand-ins'

const save = () => screen.getByRole('button', { name: 'Simpan' })

it('hands in and inspects several cards in one save', async () => {
  const { server, user } = openHandIns()
  await typeNumber(user, '0001')
  await typeNumber(user, 'kj 2612 0002')
  expect((await listedCard('0001')).getByText('KJ-2612-0001 · 12 pcs')).toBeVisible()
  expect((await listedCard('0002')).getByText(/30 · Tuti/)).toBeVisible()
  await user.click(save())
  expect(screen.getByLabelText('Penjahit yang setor')).toHaveAccessibleDescription(
    'Pilih penjahitnya dulu.',
  )
  await pickSewer(user)
  expect(screen.getByText('2 penjahit')).toBeVisible()
  await user.click(save())

  expect(await screen.findByText('2 kartu · 24 pcs · 2 penjahit')).toBeVisible()
  expect(server.sent('/rest/v1/rpc/record_hand_ins')).toHaveLength(1)
  expect(server.lastBody('record_hand_ins')).toMatchObject({
    worker_id: 'sari',
    cards: [
      { sewing_card_id: 'card-0001', is_incomplete: false, faults: [] },
      { sewing_card_id: 'card-0002', is_incomplete: false, faults: [] },
    ],
  })
  expect(await screen.findByText(/Belum ada kartu di daftar/)).toBeVisible()
  expect(screen.getByLabelText('Penjahit yang setor')).toHaveTextContent('29 · Sari')
})

it('marks what is wrong with a card in its own row', async () => {
  const { server, user } = openHandIns()
  await typeNumber(user, '0101')
  const listed = await listedCard('0101')
  await user.click(listed.getByRole('button', { name: 'Bagus, KJ-2612-0101' }))
  const fault = within(await listed.findByRole('group', { name: 'Cacat 1' }))
  await user.click(save())
  expect(await listed.findByRole('alert')).toHaveTextContent(
    'KJ-2612-0101: Isi penyebab dan jumlah setiap cacat.',
  )
  await user.selectOptions(fault.getByLabelText('Penyebab'), 'Jahitan miring')
  await user.selectOptions(fault.getByLabelText('Tindakan'), 'Rusak permanen')
  await user.selectOptions(fault.getByLabelText('Warna'), '2 · Putih')
  await user.type(fault.getByLabelText('Jumlah pcs'), '2')
  expect(listed.getByText('Cacat 2')).toBeVisible()
  await user.click(listed.getByRole('button', { name: 'Tambah yang cacat' }))
  await user.click(listed.getByRole('button', { name: 'Hapus cacat 2' }))
  expect(screen.getByText('12 pcs, 2 cacat')).toBeVisible()
  await user.click(save())
  await screen.findByText('1 kartu · 12 pcs, 2 cacat · 29 · Sari')
  expect(server.lastBody('record_hand_ins')).toMatchObject({
    cards: [
      {
        faults: [
          {
            sewing_card_item_id: 'line-2',
            outcome: 'rejected',
            reject_reason_id: 'crooked',
            quantity: 2,
          },
        ],
      },
    ],
  })
})

it('only hands in, and remembers that choice on this device', async () => {
  const { server, user } = openHandIns()
  await user.click(await screen.findByRole('radio', { name: 'Setor saja' }))
  await typeNumber(user, '0004')
  expect(await screen.findByText(/sudah disetor. Ganti ke/)).toBeVisible()
  await typeNumber(user, '0101')
  const listed = await listedCard('0101')
  await user.click(listed.getByRole('button', { name: 'Lengkap, KJ-2612-0101' }))
  await user.type(listed.getByLabelText('Yang belum disetor'), 'Dua lengan')
  await user.click(save())
  await screen.findByText('1 kartu · 12 pcs · 29 · Sari')
  expect(server.lastBody('record_hand_ins')).toMatchObject({
    cards: [
      {
        sewing_card_id: 'card-0101',
        is_incomplete: true,
        incomplete_note: 'Dua lengan',
        faults: null,
      },
    ],
  })
  expect(await screen.findByRole('radio', { name: 'Setor saja' })).toBeChecked()
})

it('leaves a card that is not complete for a later inspection', async () => {
  const { server, user } = openHandIns()
  await typeNumber(user, '0101')
  const listed = await listedCard('0101')
  await user.click(listed.getByRole('button', { name: /^Bagus/ }))
  await user.click(await listed.findByRole('checkbox', { name: 'Belum selesai semua' }))
  expect(listed.getByText(/Kartunya diperiksa nanti/)).toBeVisible()
  expect(listed.queryByRole('group', { name: 'Cacat 1' })).toBeNull()
  await user.click(save())
  await screen.findByText(/^1 kartu · 12 pcs/)
  expect(server.lastBody('record_hand_ins')).toMatchObject({
    cards: [{ is_incomplete: true, faults: null }],
  })
})

it('names the refused card and keeps the list', async () => {
  const { server, user } = openHandIns()
  await typeNumber(user, '0101')
  await typeNumber(user, '0002')
  await listedCard('0002')
  server.state.answers['POST /rest/v1/rpc/record_hand_ins'] = () => [
    { code: 'KJ009', message: 'handed in', details: 'KJ-2612-0101', hint: null },
    400,
  ]
  await user.click(save())
  expect(await (await listedCard('0101')).findByRole('alert')).toHaveTextContent(
    'KJ-2612-0101: Kartu ini sudah disetor.',
  )
  expect(await listedCard('0002')).toBeDefined()
})

it('inspects from the queue, one by one or all that are shown', async () => {
  const { server, user } = openHandIns()
  await user.click(await screen.findByRole('radio', { name: 'Setor saja' }))
  const queue = within(await screen.findByRole('list', { name: 'Menunggu diperiksa' }))
  await user.click(queue.getByRole('button', { name: /KJ-2612-0011/ }))
  expect(screen.getByRole('radio', { name: 'Setor + periksa' })).toBeChecked()
  expect((await listedCard('0011')).getByText(/tinggal diperiksa/)).toBeVisible()
  expect(queue.getByRole('button', { name: /Di daftar/ })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Periksa semua, 1 kartu' }))
  expect(await listedCard('0012')).toBeDefined()
  await user.click(save())
  await screen.findByText('2 kartu · 18 pcs · 29 · Sari')
  expect(server.lastBody('record_hand_ins')).toMatchObject({
    cards: [{ sewing_card_id: 'card-0011' }, { sewing_card_id: 'card-0012' }],
  })
  expect(server.lastBody('record_hand_ins')).not.toHaveProperty('worker_id')
  expect(await screen.findByRole('radio', { name: 'Setor saja' })).toBeChecked()
})

it('takes no more than 200 cards in one save', async () => {
  const many = Array.from({ length: 201 }, (_, index) =>
    waitingCard(String(index + 1000)),
  )
  const { user } = openHandIns(many)
  await user.click(
    await screen.findByRole('button', { name: 'Periksa semua, 201 kartu' }),
  )
  expect(await screen.findByText(/paling banyak 200 kartu/)).toBeVisible()
  expect(screen.getByText('200 kartu')).toBeVisible()
}, 20_000)

it('keeps the list as a draft', async () => {
  const { server, user } = openHandIns()
  await typeNumber(user, '0101')
  await listedCard('0101')
  user.history.push('/')
  await waitFor(() => expect(server.sent('/rest/v1/rpc/start_draft')).toHaveLength(1))
  expect(server.lastBody('start_draft')).toMatchObject({ form_name: 'sewing_hand_in' })
  user.history.push('/sewing/scan')
  expect(await listedCard('0101')).toBeDefined()
})
