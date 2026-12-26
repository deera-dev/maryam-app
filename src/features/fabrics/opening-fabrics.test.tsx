import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { openFabrics } from '../../../tests/fake-fabrics'

const page = '/fabrics/openings/new'
const save = () => screen.getByRole('button', { name: 'Simpan' })

it('records the fabrics already there, with a price still to come', async () => {
  const { server, user } = openFabrics(page)
  await user.type(await screen.findByLabelText('Bahan, baris 1'), 'wolf')
  await user.click(await screen.findByRole('option', { name: /MJF 256 Wolfis/ }))
  await waitFor(() => expect(screen.getByLabelText('Jumlah, baris 1')).toHaveFocus())
  await user.keyboard('20{Enter}10,5')
  await user.type(screen.getByLabelText('Harga per yard, baris 2'), '21000')
  expect(await screen.findByText(/^1 baris belum ada harganya/)).toBeVisible()
  const opened = within(screen.getByRole('region', { name: 'Sudah pernah diisi' }))
  expect(opened.getByText('MJF 256 Wolfis 2 · Putih')).toBeVisible()
  expect(screen.queryByLabelText('Dibayar dari')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Supplier')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Dihitung tanggal')).toHaveValue(today())
  await user.click(save())

  await waitFor(() =>
    expect(server.lastBody('record_opening_fabrics')).toMatchObject({
      counted_on: today(),
      lines: [
        { colorway_id: 'w1', quantity: 20, unit_price: null },
        { colorway_id: 'w2', quantity: 10.5, unit_price: 21_000 },
      ],
    }),
  )
  expect(user.history.location.pathname).toMatch(/^\/purchases\//)
})

it('takes one color at two prices, and a new fabric without its supplier', async () => {
  const { server, user } = openFabrics(page)
  await user.click(await screen.findByLabelText('Bahan, baris 1'))
  await user.paste(
    [
      'Bahan\tWarna\tJumlah\tHarga',
      'wolfis\thitam\t5\t20.000',
      'wolfis\thitam\t7\t22.000',
      'Voal Premium\t1 Moka\t30\t',
    ].join('\n'),
  )
  const missing = within(
    await screen.findByRole('region', { name: 'Belum ada di daftar' }),
  )
  await user.click(missing.getByRole('button', { name: 'Daftarkan Voal Premium' }))
  const card = within(screen.getByRole('group', { name: 'Bahan baru: Voal Premium' }))
  await waitFor(() => expect(card.getByLabelText('Singkatan')).toHaveValue('VLP'))
  await user.selectOptions(card.getByLabelText('Jenis bahan'), 'Polos')
  expect(card.getByLabelText('Supplier (boleh kosong)')).toHaveDisplayValue('Belum tahu')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_opening_fabrics')).toMatchObject({
      new_fabrics: [{ name: 'Voal Premium', supplier_id: null }],
      lines: [
        { quantity: 5, unit_price: 20_000 },
        { quantity: 7, unit_price: 22_000 },
        { quantity: 30, unit_price: null },
      ],
    }),
  )
})

it('says what is wrong before it is sent', async () => {
  const { server, user } = openFabrics(page)
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi dulu tabelnya.')).toBeVisible()
  await user.clear(screen.getByLabelText('Dihitung tanggal'))
  expect(
    await screen.findByText('Pilih tanggal hitungnya, paling lambat hari ini.'),
  ).toBeVisible()
  expect(server.lastBody('record_opening_fabrics')).toBeUndefined()
})
