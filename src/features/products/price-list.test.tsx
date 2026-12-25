import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openProducts } from '../../../tests/fake-products'

it('opens from the products, for who may set prices', async () => {
  const { user } = openProducts('/products')
  await user.click(await screen.findByRole('link', { name: 'Isi harga jual' }))
  expect(await screen.findByLabelText('Kode model, baris 1')).toBeVisible()
  expect(
    screen.getAllByRole('columnheader').map(({ textContent }) => textContent),
  ).toEqual(['Kode model', 'Midi', 'Jumbo'])
})

it('is not offered to who may not set prices', async () => {
  openProducts('/products', 'cashier')
  expect(await screen.findByRole('list', { name: 'Produk' })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Isi harga jual' })).not.toBeInTheDocument()
})

it('prices pasted codes, and marks what does not fit', async () => {
  const { server, user } = openProducts('/products/prices')
  await user.click(await screen.findByLabelText('Kode model, baris 1'))
  await user.paste(
    [
      'Kode\tMidi\tJumbo',
      'W-001-WLF\tRp 260.000\t',
      'W-002-WLF\t255.000\t',
      'W-002-WLF (25)\t240.000\t290.000',
      'W-009-WLF\t1.000\t',
    ].join('\n'),
  )
  expect(screen.getByLabelText('Jumbo, baris 1')).toHaveAttribute(
    'placeholder',
    '275.000',
  )
  expect(screen.getByText(/ada di dua tahun/)).toBeVisible()
  expect(screen.getByText('Kode ini tidak punya ukuran Jumbo.')).toBeVisible()
  expect(screen.getByText('Belum ada di daftar. Cek ejaannya.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('3 baris perlu dibetulkan.')).toBeVisible()
  expect(server.lastBody('save_price_list')).toBeUndefined()

  await user.click(screen.getByRole('button', { name: 'Hapus baris 4' }))
  await user.clear(screen.getByLabelText('Jumbo, baris 3'))
  expect(screen.getByLabelText('Jumbo, baris 3')).toBeDisabled()
  await user.clear(screen.getByLabelText('Kode model, baris 2'))
  await user.type(screen.getByLabelText('Kode model, baris 2'), 'w002')
  await user.click(await screen.findByRole('option', { name: /W-002-WLF \(26\)/ }))
  expect(screen.getByText('3 harga diisi')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_price_list')).toMatchObject({
      prices: [
        { product_model_id: 'older', size_id: 'midi', price: 260_000 },
        { product_model_id: 'first', size_id: 'midi', price: 255_000 },
        { product_model_id: 'twin', size_id: 'midi', price: 240_000 },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/products'))
})

it('lists the codes without a price, and fills them like the first', async () => {
  const { server, user } = openProducts('/products/prices')
  await user.click(
    await screen.findByRole('button', { name: 'Tambah 2 kode tanpa harga' }),
  )
  expect(screen.getByLabelText('Kode model, baris 1')).toHaveValue('W-002-WLF (25)')
  expect(screen.getByLabelText('Kode model, baris 2')).toHaveValue('W-003-WLF')
  expect(screen.getByText(/2 baris belum diisi harganya/)).toBeVisible()
  await user.type(screen.getByLabelText('Midi, baris 1'), '245000')
  await user.click(screen.getByRole('button', { name: /seperti baris 1/ }))
  expect(screen.getByLabelText('Midi, baris 2')).toHaveValue('245.000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_price_list')).toMatchObject({
      prices: [
        { product_model_id: 'twin', size_id: 'midi', price: 245_000 },
        { product_model_id: 'newest', size_id: 'midi', price: 245_000 },
      ],
    }),
  )
})
