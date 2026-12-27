import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { describeInYards, toYards } from '@/shared/fabrics/fabric-length'
import { openCosts } from '../../../../tests/fake-costs'

const names = [
  { part: 'lining', name: 'Asahi', price: 15_000, unit: 'yard' },
  { part: 'fabric', name: 'Brokat', price: 90_000, unit: 'panel' },
]
const part = async (name: string) => within(await screen.findByRole('region', { name }))
const save = () => screen.getByRole('button', { name: 'Simpan' })

it('counts every length in yards', () => {
  expect(toYards(350, 'centimeter')).toBe(3.8276)
  expect(toYards(3.5, 'meter')).toBe(3.8276)
  expect(toYards(3.5, 'yard')).toBe(3.5)
  expect(describeInYards(3.5, 'meter')).toBe('3,5 m × 100 ÷ 91,44 = 3,8276 yard')
  expect(describeInYards(2, 'panel')).toBeNull()
})

it('takes lining as the cutting book writes it', async () => {
  const { server, user } = openCosts('/products/first/costs', { names })
  const lining = await part('Puring')
  await user.type(lining.getByLabelText('Dipakai, Puring'), '350')
  await user.selectOptions(lining.getByLabelText('Diukur dalam, Puring'), 'Cm')
  await user.type(lining.getByLabelText('Untuk berapa baju, Puring'), '4')
  expect(lining.getByText('350 cm ÷ 91,44 = 3,8276 yard')).toBeVisible()
  await user.type(lining.getByLabelText('Nama, Puring'), 'asahi')
  expect(lining.getByLabelText('Harga per yard, asahi')).toHaveValue('Rp 15.000')
  expect(lining.getByText('Dari harga beli terakhir. Boleh diganti.')).toBeVisible()
  expect(
    lining.getByText(/^3,8276 yard × Rp\s15.000 ÷ 4 = Rp\s14.354 per baju$/),
  ).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      items: [
        {
          part: 'lining',
          name: 'asahi',
          quantity: 350,
          unit: 'centimeter',
          unit_price: 15_000,
          for_pieces: 4,
        },
      ],
    }),
  )
})

it('keeps fabric that is sold per panel per panel, and lining without a name', async () => {
  const { server, user } = openCosts('/products/first/costs', { names })
  const lining = await part('Puring')
  await user.type(lining.getByLabelText('Dipakai, Puring'), '2')
  await user.type(lining.getByLabelText('Harga per yard, Puring'), '12000')
  await user.click(lining.getByRole('button', { name: 'Tambah puring' }))
  await user.type(lining.getByLabelText('Nama, Puring 2'), 'Brokat')
  expect(lining.queryByLabelText('Diukur dalam, Brokat')).not.toBeInTheDocument()
  await user.type(lining.getByLabelText('Dipakai (panel), Brokat'), '1')
  expect(lining.getByText(/^1 panel × Rp\s90.000 = Rp\s90.000 per baju$/)).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      items: [
        { part: 'lining', name: 'Puring', quantity: 2, unit: 'yard' },
        { part: 'lining', name: 'Brokat', quantity: 1, unit: 'panel' },
      ],
    }),
  )
})

it('shows lining that was cut, and keeps a plain cost as it was typed', async () => {
  const lining = {
    name: 'Asahi',
    unit: 'yard' as const,
    quantity: 5,
    unit_price: 15_000,
    total: 75_000,
  }
  openCosts('/products/first/costs', {
    costs: {
      lining_cost: 75_000,
      records: { fabric: [], lining: [lining], supply: [], sewing: [] },
    },
  })
  expect(await screen.findByRole('region', { name: 'Puring' })).toHaveTextContent(
    /5 yard × Rp\s15.000 = Rp\s75.000 ÷ 10 pcs/,
  )
  expect(screen.queryByRole('button', { name: 'Tambah puring' })).not.toBeInTheDocument()
  cleanup()

  openCosts('/products/first/costs', {
    costs: {
      items: [
        {
          part: 'lining',
          name: null,
          quantity: 1,
          unit: null,
          unit_price: 60_000,
          for_pieces: 5,
          counted_pieces: 10,
          total: 120_000,
          is_standard: false,
          standard_quantity: null,
          standard_price: null,
        },
      ],
    },
  })
  const plain = await part('Puring')
  expect(plain.getByLabelText('Biaya, Puring')).toHaveValue('Rp 60.000')
  expect(plain.getByLabelText('Untuk berapa baju, Puring')).toHaveValue('5')
})
