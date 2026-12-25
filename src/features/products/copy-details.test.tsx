import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openProducts } from '../../../tests/fake-products'

it('fills what is empty from another code', async () => {
  const { server, user } = openProducts('/products/first')
  await user.click(await screen.findByRole('button', { name: 'Salin dari kode lain' }))
  const sheet = within(
    await screen.findByRole('dialog', { name: 'Salin dari kode lain' }),
  )
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF · 25/ }))
  expect(await screen.findByText(/^Kode itu tidak punya foto atau harga/)).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Salin dari kode lain' }))
  const again = within(
    await screen.findByRole('dialog', { name: 'Salin dari kode lain' }),
  )
  expect(again.queryByRole('button', { name: /^W-002-WLFmulai/ })).toBeNull()
  await user.click(await again.findByRole('button', { name: /mulai Rp 250\.000/ }))
  expect(await screen.findByText('Rp 275.000')).toBeVisible()
  expect(server.lastBody('copy_product_details')).toEqual({
    product_model_id: 'first',
    from_product_model_id: 'older',
  })
  expect(
    screen.queryByRole('button', { name: 'Salin dari kode lain' }),
  ).not.toBeInTheDocument()
})
