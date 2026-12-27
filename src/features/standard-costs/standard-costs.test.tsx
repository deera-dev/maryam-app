import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCosts } from '../../../tests/fake-costs'

const empty = { lines: [], changed_on: null, model_count: 118, final_count: 3 }
const filled = {
  ...empty,
  lines: [
    { name: 'Plastik packing', quantity: 1, unit_price: 1_800 },
    { name: 'Kancing', quantity: 0, unit_price: 500 },
  ],
}

function openStandards(saved: typeof empty | typeof filled, sees = true) {
  const opened = openCosts('/settings/standard-costs', { sees })
  Object.assign(opened.server.state.answers, {
    'POST /rest/v1/rpc/get_standard_costs': () => [saved],
    'POST /rest/v1/rpc/save_standard_costs': () => [null, 204],
  })
  return opened
}

it('starts with the usual names, and saves only what has a price', async () => {
  const { server, user } = openStandards(empty)
  expect(await screen.findByLabelText('Nama, baris 1')).toHaveValue('Plastik packing')
  expect(screen.getByText(/7 baris belum ada harganya/)).toBeVisible()
  expect(screen.getByText(/HPP 118 kode ikut dihitung ulang/)).toBeVisible()
  await user.type(screen.getByLabelText('Harga satuan, baris 1'), '1800')
  await user.type(screen.getByLabelText('Harga satuan, baris 7'), '500')
  expect(screen.getByText(/^Rp\s1.800$/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_standard_costs')).toEqual(
      expect.objectContaining({ lines: filled.lines }),
    ),
  )
  expect(server.lastBody('save_standard_costs')).not.toHaveProperty('starts_on')
  await waitFor(() => expect(user.history.location.pathname).toBe('/settings'))
})

it('lets a new price start on a day', async () => {
  const { server, user } = openStandards(filled)
  const price = await screen.findByLabelText('Harga satuan, baris 1')
  expect(price).toHaveValue('1.800')
  expect(screen.getByLabelText('Mulai tanggal potong')).toBeChecked()
  await user.clear(price)
  await user.type(price, '2000')
  await user.type(screen.getByLabelText('Nama, baris 3'), 'kancing')
  await user.type(screen.getByLabelText('Harga satuan, baris 3'), '1')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Nama ini sudah ada di atas.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus baris 3' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_standard_costs')).toMatchObject({
      starts_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      lines: [{ name: 'Plastik packing', unit_price: 2_000 }, { name: 'Kancing' }],
    }),
  )
})

it('stays closed without the permission', async () => {
  openStandards(filled, false)
  expect(await screen.findByRole('heading', { name: 'Harga dasar' })).toBeVisible()
  expect(screen.queryByLabelText('Nama, baris 1')).not.toBeInTheDocument()
})

it.each([
  ['/settings', 'Pengaturan'],
  ['/products/costs', 'HPP'],
])('goes back to %s when it was opened there', async (path, title) => {
  const { user } = openStandards(filled)
  await screen.findByLabelText('Nama, baris 1')
  user.history.push(path)
  await user.click(await screen.findByRole('link', { name: 'Harga dasar' }))
  await screen.findByLabelText('Nama, baris 1')
  const header = screen.getByRole('heading', { name: 'Harga dasar' }).closest('header')
  await user.click(within(header as HTMLElement).getByRole('link', { name: title }))
  await waitFor(() => expect(user.history.location.pathname).toBe(path))

  await user.click(await screen.findByRole('link', { name: 'Harga dasar' }))
  await screen.findByLabelText('Nama, baris 1')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(user.history.location.pathname).toBe(path))
})
