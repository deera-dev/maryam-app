import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFinishing } from '../../../tests/fake-finishing'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('sends pieces back to the sewer of their card', async () => {
  const { server, user } = openFinishing('/finishing/defects/new?model=first')
  await user.click(await screen.findByRole('button', { name: 'Tambah barang rusak' }))
  await user.click(screen.getByRole('button', { name: 'Hapus barang rusak 2' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Isi dulu warna, alasan/)).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Warna dan ukuran'), 'white-midi')
  expect(screen.getByLabelText('Kartu jahit')).toHaveValue('')
  await user.selectOptions(screen.getByLabelText('Warna dan ukuran'), 'black-midi')
  expect(screen.getByLabelText('Kartu jahit')).toHaveValue('card')
  await user.selectOptions(screen.getByLabelText('Penyebab'), 'loose')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_finishing_defects')).toMatchObject({
      product_model_id: 'first',
      lines: [
        {
          product_item_id: 'black-midi',
          outcome: 'repair',
          reject_reason_id: 'loose',
          sewing_card_id: 'card',
          quantity: 1,
        },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/finishing/first'))
})

it('takes a ruined piece without a card', async () => {
  const { server, user } = openFinishing('/finishing/defects/new?model=first')
  await user.click(await screen.findByLabelText('Rusak permanen'))
  await user.selectOptions(screen.getByLabelText('Warna dan ukuran'), 'white-midi')
  await user.selectOptions(screen.getByLabelText('Penyebab'), 'loose')
  await user.clear(screen.getByLabelText('Pcs'))
  await user.type(screen.getByLabelText('Pcs'), '2')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_finishing_defects')).toMatchObject({
      lines: [{ outcome: 'rejected', sewing_card_id: null, quantity: 2 }],
    }),
  )
})

it('notes that repaired pieces came back', async () => {
  const { server, user } = openFinishing('/finishing/defects')
  expect(await namesShown('Barang rusak')).toEqual([
    expect.stringMatching(/^W-002-WLF · 1 · Hitam, Midi2 pcs/),
  ])
  await user.click(screen.getByRole('button', { name: 'Sudah kembali' }))
  expect(await screen.findByText(/Kembali 25 Des 2026/)).toBeVisible()
  expect(server.lastBody('return_finishing_repair')).toEqual({
    finishing_defect_id: 'defect',
  })
})

it('takes back a defect that was a mistake', async () => {
  const { user } = openFinishing('/finishing/defects')
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah catat')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Alasan: Salah catat')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Sudah kembali' })).not.toBeInTheDocument()
})
