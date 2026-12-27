import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { listed, sampleCosts } from '../../../tests/fake-costs'
import { openProducts } from '../../../tests/fake-products'

const sewing = {
  part: 'sewing',
  name: null,
  quantity: 1,
  unit: null,
  unit_price: 20_000,
  for_pieces: 1,
  counted_pieces: 10,
  total: 200_000,
  is_standard: false,
  standard_quantity: null,
  standard_price: null,
}

function openTyped(items: object[]) {
  const opened = openProducts('/products/first?tab=cost')
  opened.server.state.answers['POST /rest/v1/rpc/get_product_costs'] = () => [
    [{ ...sampleCosts, items }],
  ]
  return opened
}

it('copies what was typed for one code to many other codes', async () => {
  const { server, user } = openTyped([sewing, { ...sewing, part: 'other', name: 'Foto' }])
  server.state.answers['POST /rest/v1/rpc/list_product_costs'] = () => [
    ['second', 'third'].map((id) => ({ ...listed, id, code: `W-${id}` })),
  ]
  server.state.answers['POST /rest/v1/rpc/copy_product_costs'] = () => [2]

  await user.click(await screen.findByRole('button', { name: 'Salin ke kode lain' }))
  expect(screen.getByText(/^Yang disalin: Upah jahit\./)).toBeVisible()
  await user.click(await screen.findByRole('button', { name: /^W-second/ }))
  await user.click(screen.getByRole('button', { name: /^W-third/ }))
  await user.click(screen.getByRole('button', { name: 'Salin ke 2 kode' }))
  await waitFor(() =>
    expect(server.lastBody('copy_product_costs')).toEqual({
      from_id: 'first',
      to_ids: ['second', 'third'],
    }),
  )
  expect(await screen.findByText('2 kode terisi')).toBeVisible()
})

it('has nothing to copy while nothing was typed', async () => {
  openTyped([{ ...sewing, part: 'supply', name: 'Plastik', is_standard: true }])
  expect(await screen.findByRole('link', { name: 'Isi HPP' })).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Salin ke kode lain' }),
  ).not.toBeInTheDocument()
})
