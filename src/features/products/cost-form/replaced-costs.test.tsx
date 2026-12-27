import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCosts } from '../../../../tests/fake-costs'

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
