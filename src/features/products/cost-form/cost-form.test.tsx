import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCosts } from '../../../../tests/fake-costs'

const unrecorded = {
  fabric_cost: 0,
  supply_cost: 0,
  cutting_cost: 0,
  sewing_cost: 0,
  finishing_cost: 0,
  cutting_rate: null,
  cutting_spreads: null,
  finishing_tasks: [],
  records: { fabric: [], lining: [], supply: [], sewing: [] },
  gaps: ['fabric' as const],
}
const item = {
  part: 'supply' as const,
  name: 'Plastik',
  quantity: 1,
  unit: null,
  unit_price: 1_800,
  for_pieces: 1,
  counted_pieces: 10,
  total: 18_000,
  is_standard: true,
  standard_quantity: 1,
  standard_price: 1_800,
}
const part = (name: string) => screen.findByRole('region', { name })

it('does not take costs from who may not see them', async () => {
  openCosts('/products/first/costs', { sees: false })
  expect(await screen.findByRole('heading', { name: 'Isi HPP' })).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Kain' })).not.toBeInTheDocument()
})

it('shows how every recorded part is counted', async () => {
  openCosts('/products/first/costs')
  expect(await part('Kain')).toHaveTextContent(
    /Rp\s29.000.*14,5 yard × Rp\s20.000 = Rp\s290.000 ÷ 10 pcs/,
  )
  expect(await part('Alat dan aksesoris')).toHaveTextContent(/60 pcs = Rp\s480.000/)
  expect(await part('Upah potong')).toHaveTextContent(/10 pcs × Rp\s4.000 = Rp\s40.000/)
  expect(await part('Upah jahit')).toHaveTextContent(/10 pcs × Rp\s6.000/)
  expect(await part('Finishing')).toHaveTextContent(/Setrika.*10 pcs = Rp\s20.000/)
  expect(screen.queryByLabelText('Upah per baju, Upah jahit')).not.toBeInTheDocument()
  expect(await part('Rincian HPP')).toHaveTextContent(/HPP produksi.*Rp\s94.700/)
})

it('counts what is typed, and saves it', async () => {
  const { server, user } = openCosts('/products/first/costs', { costs: unrecorded })
  const fabric = within(await part('Kain'))
  expect(fabric.getByLabelText('Nama, Wolfis')).toHaveValue('Wolfis')
  expect(fabric.getByLabelText('Untuk berapa baju, Wolfis')).toHaveValue('10')
  await user.type(fabric.getByLabelText('Dipakai, Wolfis'), '14,5')
  await user.type(fabric.getByLabelText('Harga per yard, Wolfis'), '20000')
  expect(
    fabric.getByText(/^14,5 yard × Rp\s20.000 ÷ 10 = Rp\s29.000 per baju$/),
  ).toBeVisible()
  await user.type(screen.getByLabelText('Upah per baju, Upah jahit'), '35000')
  await user.type(screen.getByLabelText('Biaya, Bordir'), '100000')
  await user.type(screen.getByLabelText('Untuk berapa baju, Bordir'), '10')
  expect(screen.getByText(/^Rp\s100.000 ÷ 10 = Rp\s10.000 per baju$/)).toBeVisible()
  await user.click(screen.getByLabelText('Tidak pakai finishing'))
  expect(screen.queryByLabelText('Upah per baju, Finishing')).not.toBeInTheDocument()

  const items = [
    {
      part: 'fabric',
      name: 'Wolfis',
      quantity: 14.5,
      unit: 'yard',
      unit_price: 20_000,
      for_pieces: 10,
    },
    { part: 'sewing', name: null, quantity: 1, unit_price: 35_000, for_pieces: 1 },
    { part: 'embroidery', name: null, quantity: 1, unit_price: 100_000, for_pieces: 10 },
  ]
  await waitFor(() =>
    expect(server.lastBody('preview_product_costs')).toEqual({
      product_model_id: 'first',
      items,
      without_supplies: false,
      without_finishing: true,
    }),
  )
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      product_model_id: 'first',
      items,
      without_finishing: true,
    }),
  )
  await waitFor(() => expect(user.history.location.href).toBe('/products/first?tab=cost'))
})

it('adds accessories with the price that is known', async () => {
  const { server, user } = openCosts('/products/first/costs', {
    costs: unrecorded,
    names: [{ part: 'supply', name: 'Kancing', price: 500 }],
  })
  await user.click(
    await screen.findByRole('button', { name: 'Tambah alat atau aksesoris' }),
  )
  const supplies = within(await part('Alat dan aksesoris'))
  await user.type(supplies.getByLabelText(/^Nama/), 'kancing')
  expect(supplies.getByLabelText(/^Harga/)).toHaveValue('Rp 500')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await supplies.findByText('Isi jumlahnya, misal 6 atau 0,25.')).toBeVisible()
  expect(screen.getByText(/^1 baris belum benar/)).toBeVisible()
  await user.type(supplies.getByLabelText(/^Jumlah per baju/), '6')
  expect(supplies.getByText(/^6 × Rp\s500 = Rp\s3.000 per baju$/)).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Tambah alat atau aksesoris' }))
  await user.type(supplies.getByLabelText('Nama, Alat dan aksesoris 2'), 'KANCING')
  await user.type(supplies.getByLabelText('Jumlah per baju, KANCING'), '1')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await supplies.findByText('Nama ini sudah ada di atas.')).toBeVisible()
  await user.click(supplies.getByRole('button', { name: 'Hapus KANCING' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      items: [{ part: 'supply', name: 'kancing', quantity: 6, unit_price: 500 }],
    }),
  )
})

it('changes a standard price for one code only', async () => {
  const { server, user } = openCosts('/products/first/costs', {
    costs: {
      ...unrecorded,
      items: [
        item,
        { ...item, name: 'Kancing', quantity: 0, unit_price: 500, standard_quantity: 0 },
      ],
    },
  })
  const supplies = within(await part('Alat dan aksesoris'))
  expect(supplies.getByText(/^1 × Rp\s1.800 = Rp\s1.800 per baju$/)).toBeVisible()
  expect(supplies.getByText(/^Isi jumlahnya untuk model ini/)).toBeVisible()
  await user.click(supplies.getByRole('button', { name: 'Ubah Plastik' }))
  await user.clear(supplies.getByLabelText('Jumlah per baju, Plastik'))
  await user.type(supplies.getByLabelText('Jumlah per baju, Kancing'), '0')
  expect(supplies.getByText('Tidak dipakai di kode ini')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      items: [
        { name: 'Plastik', quantity: 0, unit_price: 1_800 },
        { name: 'Kancing', quantity: 0, unit_price: 500 },
      ],
    }),
  )
})

it('says when a record took the place of what was typed', async () => {
  openCosts('/products/first/costs', {
    costs: {
      items: [
        {
          ...item,
          is_standard: false,
          standard_quantity: null,
          standard_price: null,
          counted_pieces: 0,
          total: 0,
        },
        {
          ...item,
          part: 'sewing',
          name: null,
          unit_price: 5_000,
          is_standard: false,
          standard_quantity: null,
          standard_price: null,
          counted_pieces: 4,
          total: 20_000,
        },
      ],
      typed: {
        note: 'Dada',
        known_cost: 65_000,
        counts_known: false,
        without_supplies: false,
        without_finishing: false,
      },
    },
  })
  expect(await part('Alat dan aksesoris')).toHaveTextContent(
    'Tidak dihitung lagi, karena sudah ada catatannya.',
  )
  expect(await part('Upah jahit')).toHaveTextContent(
    'Dihitung untuk 4 pcs yang belum ada catatannya.',
  )
  expect(screen.getByLabelText(/^HPP per baju/)).toHaveValue('Rp 65.000')
  expect(screen.getByText(/^Tidak dipakai, karena semua bagian/)).toBeVisible()
  expect(screen.getByLabelText(/^Catatan/)).toHaveValue('Dada')
})
