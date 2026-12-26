import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCorrection } from '../../../tests/fake-cutting'

it('opens with what was recorded, and saves only with a reason', async () => {
  const { server, user } = openCorrection()
  const wolfis = within(await screen.findByRole('group', { name: 'Wolfis' }))
  expect(await wolfis.findByLabelText('BL-1, masuk 1 Des 2026')).toHaveValue('10')
  expect(wolfis.getByLabelText('BL-2, masuk 20 Des 2026')).toHaveValue('4,5')
  expect(wolfis.getByLabelText('3 · Merah')).toHaveValue('2')
  expect(screen.queryByLabelText('Tukang potong')).not.toBeInTheDocument()
  expect(server.lastBody('preview_cutting')).toMatchObject({
    product_model_id: 'model',
    main_fabric_id: 'wolfis',
  })

  await user.click(
    wolfis.getByRole('button', { name: 'Pilihkan lot otomatis, 1 · Hitam' }),
  )
  expect(wolfis.getByLabelText('1 · Hitam')).toHaveValue('14,5')
  const results = within(await screen.findByRole('region', { name: 'Hasil potong' }))
  const black = within(results.getByRole('group', { name: '1 · Hitam' }))
  await user.clear(black.getByLabelText('Midi'))
  await user.type(black.getByLabelText('Midi'), '9')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi alasannya dulu.')).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_cutting')).toMatchObject({
      product_model_id: 'model',
      cut_on: '2026-12-20',
      usages: [
        { colorway_id: 'wolfis-1', unit: 'yard', quantity: 14.5 },
        { colorway_id: 'wolfis-3', unit: 'yard', quantity: 2 },
      ],
      results: [
        { colorway_id: 'wolfis-1', size_id: 'midi', quantity: 9 },
        { colorway_id: 'wolfis-3', size_id: 'jumbo', quantity: 2 },
      ],
      note: 'Catatan lama',
      reason: 'Salah hitung',
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/products/model'))
})

it('corrects only the pieces of a cut whose fabric was never recorded', async () => {
  const { server, user } = openCorrection({ usages: [], note: null })
  const results = within(await screen.findByRole('region', { name: 'Hasil potong' }))
  expect(await results.findByRole('group', { name: '3 · Merah' })).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Tambah kain lain' }),
  ).not.toBeInTheDocument()
  const black = within(results.getByRole('group', { name: '1 · Hitam' }))
  await user.type(black.getByLabelText('Jumbo'), '3')
  await user.type(screen.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_cutting')).toMatchObject({
      usages: [],
      results: [
        { colorway_id: 'wolfis-1', size_id: 'midi', quantity: 7 },
        { colorway_id: 'wolfis-1', size_id: 'jumbo', quantity: 3 },
        { colorway_id: 'wolfis-3', size_id: 'jumbo', quantity: 2 },
      ],
    }),
  )
})

it('keeps the pieces without a color of a cut whose fabric was recorded late', async () => {
  const { server, user } = openCorrection({
    is_uncolored: true,
    results: [{ id: 'wolfis-2', sizes: [{ id: 'midi', quantity: 9 }] }],
  })
  const wolfis = within(await screen.findByRole('group', { name: 'Wolfis' }))
  await user.type(await wolfis.findByLabelText('3 · Merah'), '1')
  const results = within(await screen.findByRole('region', { name: 'Hasil potong' }))
  expect(await results.findByRole('group', { name: '2 · Putih' })).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Salah ketik')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_cutting')).toMatchObject({
      usages: [{ colorway_id: 'wolfis-1' }, { colorway_id: 'wolfis-3', quantity: 21 }],
      results: [{ colorway_id: 'wolfis-2', size_id: 'midi', quantity: 9 }],
    }),
  )
})

it('leaves a voided cut alone', async () => {
  openCorrection({ is_voided: true })
  expect(await screen.findByText('Potongan ini sudah dibatalkan.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Simpan' })).not.toBeInTheDocument()
})

it('says so when a cut is not there', async () => {
  openCorrection(null)
  expect(await screen.findByRole('link', { name: 'Produk' })).toBeVisible()
})
