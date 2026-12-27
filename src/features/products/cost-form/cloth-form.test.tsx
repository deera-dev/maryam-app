import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { writeRows } from '@/shared/entry-table/entry-rows'
import { describeInYards, toYards } from '@/shared/fabrics/fabric-length'
import { openCosts } from '../../../../tests/fake-costs'
import { readTypedCosts } from './typed-costs'

const names = [
  { part: 'fabric', name: 'Asahi', price: 15_000, unit: 'yard', is_lining: true },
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

it('adds lining as one more fabric, as the cutting book writes it', async () => {
  const { server, user } = openCosts('/products/first/costs', { names })
  const fabric = await part('Kain dan puring')
  await user.click(fabric.getByRole('button', { name: 'Tambah kain atau puring' }))
  await user.type(fabric.getByLabelText(/^Nama/), 'asahi')
  await user.type(fabric.getByLabelText('Dipakai, asahi'), '350')
  await user.selectOptions(fabric.getByLabelText('Diukur dalam, asahi'), 'Cm')
  await user.type(fabric.getByLabelText('Untuk berapa baju, asahi'), '4')
  expect(fabric.getByText('350 cm ÷ 91,44 = 3,8276 yard')).toBeVisible()
  expect(fabric.getByLabelText('Harga per yard, asahi')).toHaveValue('Rp 15.000')
  expect(fabric.getByText('Dari harga beli terakhir. Boleh diganti.')).toBeVisible()
  expect(
    fabric.getByText(/^3,8276 yard × Rp\s15.000 ÷ 4 = Rp\s14.354 per baju$/),
  ).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      items: [
        {
          part: 'fabric',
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

it('keeps fabric that is sold per panel per panel, and asks for a name', async () => {
  const { server, user } = openCosts('/products/first/costs', { names })
  const fabric = await part('Kain dan puring')
  await user.click(fabric.getByRole('button', { name: 'Tambah kain atau puring' }))
  await user.type(fabric.getByLabelText(/^Dipakai/), '1')
  await user.click(save())
  expect(await fabric.findByText('Isi namanya.')).toBeVisible()
  await user.type(fabric.getByLabelText(/^Nama/), 'Brokat')
  expect(fabric.queryByLabelText('Diukur dalam, Brokat')).not.toBeInTheDocument()
  expect(fabric.getByLabelText('Dipakai (panel), Brokat')).toHaveValue('1')
  expect(fabric.getByText(/^1 panel × Rp\s90.000 = Rp\s90.000 per baju$/)).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      items: [{ part: 'fabric', name: 'Brokat', quantity: 1, unit: 'panel' }],
    }),
  )
})

it('keeps a lining cost of before as it is, until it is typed anew', async () => {
  const { server, user } = openCosts('/products/first/costs', {
    costs: {
      items: [
        {
          part: 'fabric',
          name: 'Puring',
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
  const fabric = await part('Kain dan puring')
  expect(fabric.getByText(/^Rp\s60.000 ÷ 5 = Rp\s12.000 per baju$/)).toBeVisible()
  expect(fabric.getByText(/^Dulu diketik sebagai biaya/)).toBeVisible()
  await user.type(screen.getByLabelText(/^Catatan/), 'Cek')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      items: [{ name: 'Puring', quantity: 1, unit_price: 60_000, for_pieces: 5 }],
    }),
  )
  expect(server.lastBody('save_product_costs')).not.toHaveProperty('items.0.unit')
  await waitFor(() => expect(screen.queryByLabelText(/^Catatan/)).not.toBeInTheDocument())
})

it('moves parts of an older draft to their new place', () => {
  const draft = writeRows([
    { part: 'lining', name: '', quantity: '', price: '100', pieces: '' },
    { part: 'embroidery', name: '', quantity: '', price: '5000', pieces: '2' },
    { part: 'embroidery', name: '', quantity: '', price: '', pieces: '' },
  ])
  expect(readTypedCosts(draft).items).toEqual([
    { part: 'fabric', name: 'Puring', quantity: 1, unit_price: 100, for_pieces: 1 },
    { part: 'supply', name: 'Bordir', quantity: 1, unit_price: 5_000, for_pieces: 2 },
  ])
})
