import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openSales } from '../../../tests/fake-sales'

const goods = () => screen.findByRole('list', { name: 'Pilih barang' })
const picked = () => screen.findByRole('list', { name: 'Barang yang dipilih' })
const press = (user: UserEvent, name: string | RegExp) =>
  user.click(screen.getByRole('button', { name }))

async function openSize(user: UserEvent, name: RegExp, place = 0) {
  const button = within(await goods()).getAllByRole('button', { name })[place]
  if (button) await user.click(button)
  return within(await screen.findByRole('dialog'))
}

async function addSet(user: UserEvent) {
  const [midi] = within(await goods()).getAllByRole('button', { name: /^Midi/ })
  if (midi) await user.click(midi)
}

async function openPieces(user: UserEvent) {
  await goods()
  await press(user, 'Satuan W-002-WLF')
  return within(await screen.findByRole('dialog', { name: 'W-002-WLF' }))
}

it('sells one set for cash in few taps, exact money needs no typing', async () => {
  const { server, user } = openSales('/sales/new')
  await addSet(user)
  expect(within(await picked()).getByText(/1 seri, 2 pcs x Rp.250\.000/)).toBeVisible()
  await press(user, 'Keranjang')
  await press(user, 'Bayar')
  expect(await screen.findByText(/^ST-2612-0001 tersimpan, Rp.500\.000$/)).toBeVisible()
  expect(server.lastBody('record_sale')).toMatchObject({
    location_id: 'store',
    lines: [
      {
        unit: 'color_set',
        price: 250_000,
        items: [
          { product_item_id: 'black-midi', quantity: 1 },
          { product_item_id: 'white-midi', quantity: 1 },
        ],
      },
    ],
    payment_method: 'cash',
    discount: 0,
    customer_name: '',
  })
  expect(server.lastBody('record_sale')).not.toHaveProperty('cash_received')
})

it('says on the button that the price is for one piece', async () => {
  openSales('/sales/new')
  const [midi] = within(await goods()).getAllByRole('button', { name: /^Midi/ })
  expect(midi).toHaveTextContent(/^Midi Rp.250\.000 per pcs/)
})

it('leaves out a colour that has run out, and says so on the button', async () => {
  const { user } = openSales('/sales/new')
  await addSet(user)
  const sheet = await openSize(user, /^Midi/)
  await user.click(sheet.getByRole('button', { name: 'Tambah Jumlah seri' }))
  expect(sheet.getByRole('alert')).toHaveTextContent(
    'Seri tidak lengkap: 2 · Putih tinggal 1.',
  )
  await user.click(sheet.getByRole('button', { name: 'Ubah' }))
  expect(within(await picked()).getByText('1 · Hitam')).toBeVisible()
})

it('sells single pieces at another price, with a discount in percent and change', async () => {
  const { server, user } = openSales('/sales/new')
  const sheet = await openPieces(user)
  await user.click(sheet.getByLabelText('Midi'))
  expect(sheet.getByLabelText('Satuan')).toBeChecked()
  await user.click(sheet.getByRole('button', { name: 'Masukkan' }))
  expect(sheet.getByRole('alert')).toHaveTextContent('Isi jumlahnya dulu.')
  await user.click(sheet.getByRole('button', { name: 'Tambah 1 · Hitam' }))
  const price = sheet.getByLabelText('Harga per pcs')
  await user.clear(price)
  await user.type(price, '200000')
  expect(sheet.getByText(/Harga biasa Rp.250\.000/)).toBeVisible()
  await user.type(price, '{Enter}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  await user.click(screen.getByLabelText('Persen'))
  await user.type(screen.getByLabelText('Diskon (%)'), '10x')
  expect(screen.getByText(/Sebelum diskon Rp.200\.000/)).toBeVisible()
  await user.type(screen.getByLabelText('Uang diterima'), '100000')
  await press(user, 'Bayar')
  expect(await screen.findByText('Uangnya kurang dari total belanja.')).toBeVisible()
  await press(user, /^Rp.200\.000$/)
  expect(screen.getByText('Kembalian')).toBeVisible()
  await press(user, 'Bayar')
  await waitFor(() =>
    expect(server.lastBody('record_sale')).toMatchObject({
      discount: 20_000,
      cash_received: 200_000,
      lines: [{ unit: 'single_piece', price: 200_000 }],
    }),
  )
})

it('asks for goods first, and for a discount below the total', async () => {
  const { user } = openSales('/sales/new')
  await goods()
  await press(user, 'Bayar')
  expect(await screen.findByText('Pilih barangnya dulu.')).toBeVisible()
  await addSet(user)
  await user.type(screen.getByLabelText('Diskon'), '500000')
  await press(user, 'Bayar')
  expect(await screen.findByText(/Diskonnya harus lebih kecil/)).toBeVisible()
})

it('asks for the money first, then for a discount and the buyer', async () => {
  const { user } = openSales('/sales/new')
  await addSet(user)
  const received = await screen.findByLabelText('Uang diterima')
  for (const later of ['Diskon', /^Nama .*pembeli/]) {
    const place = received.compareDocumentPosition(screen.getByLabelText(later))
    expect(place).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  }
})

it('asks for a price when the size has none yet', async () => {
  const { user } = openSales('/sales/new')
  const sheet = await openSize(user, /^Jumbo Belum ada harga/)
  expect(sheet.getByText('Harga ukuran ini belum diisi.')).toBeVisible()
  await user.click(sheet.getByRole('button', { name: 'Tambah 1 · Hitam' }))
  await user.click(sheet.getByRole('button', { name: 'Masukkan' }))
  expect(await sheet.findByText('Isi harganya dulu.')).toBeVisible()
})

it('changes a picked line to another size and removes it', async () => {
  const { user } = openSales('/sales/new')
  await addSet(user)
  await press(user, 'Ubah W-002-WLF Midi')
  const sheet = within(await screen.findByRole('dialog', { name: 'W-002-WLF Midi' }))
  await user.click(await sheet.findByLabelText('Jumbo'))
  await user.click(sheet.getByRole('button', { name: 'Tambah 1 · Hitam' }))
  await user.type(sheet.getByLabelText('Harga per pcs'), '90000')
  await user.click(sheet.getByRole('button', { name: 'Masukkan' }))
  expect(within(await picked()).getAllByRole('listitem')).toHaveLength(1)
  await press(user, 'Hapus W-002-WLF Jumbo')
  expect(await screen.findByText('Belum ada barang yang dipilih.')).toBeVisible()
})

it('shows photos when asked, and remembers it on this device', async () => {
  const { user } = openSales('/sales/new')
  await goods()
  await press(user, 'Foto')
  expect(within(await goods()).getAllByRole('button', { name: /^Midi/ })).toHaveLength(2)
  await user.click(within(await goods()).getByRole('button', { name: /W-003-WLF/ }))
  const sheet = within(await screen.findByRole('dialog', { name: 'W-003-WLF · 2026' }))
  await user.click(sheet.getByRole('button', { name: 'Tambah 4 · Merah' }))
  await user.click(sheet.getByRole('button', { name: 'Masukkan' }))
  expect(within(await picked()).getByText('4 · Merah: 1')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Kode' })).toBeVisible()
  await user.type(screen.getByRole('searchbox'), 'w-002{Enter}')
  await waitFor(async () =>
    expect(within(await goods()).getAllByRole('listitem')).toHaveLength(1),
  )
})

it('lets the owner pick the store first', async () => {
  const { user } = openSales('/sales/new', { brand: { roles: [], is_owner: true } })
  await user.selectOptions(await screen.findByLabelText('Toko'), 'Toko 2')
  await addSet(user)
  await user.click(screen.getByLabelText('QRIS'))
  expect(screen.queryByLabelText('Uang diterima')).toBeNull()
  await press(user, 'Bayar')
  expect(await screen.findByText(/^ST-2612-0001 tersimpan/)).toBeVisible()
  expect(screen.getByLabelText('Toko')).toHaveValue('other')
})

it('explains why a cashier without a store cannot sell', async () => {
  openSales('/sales/new', { own: [] })
  expect(await screen.findByText(/belum|Belum/)).toBeVisible()
})
