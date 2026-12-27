import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openProducts } from '../../../tests/fake-products'

it('shows the sizes that run low, and changes their minimum', async () => {
  const { server, user } = openProducts('/products/first')
  await user.click(await screen.findByRole('tab', { name: 'Stok' }))
  const minimums = within(await screen.findByRole('list', { name: 'Batas minimum' }))
  expect(minimums.getAllByRole('listitem')).toHaveLength(1)
  expect(minimums.getByText('Menipis')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Atur batas minimum' }))

  const midi = await screen.findByRole('textbox', { name: 'Midi' })
  expect(midi).toHaveValue('10')
  expect(midi).toHaveAccessibleDescription('Sisa 8')
  await user.clear(midi)
  await user.type(screen.getByLabelText('Jumbo'), 'lima')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/^Isi angka 0 sampai 99.999/)).toBeVisible()
  await user.clear(screen.getByLabelText('Jumbo'))
  await user.type(screen.getByLabelText('Jumbo'), '5')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_product_minimums')).toMatchObject({
      product_model_id: 'first',
      minimums: [
        { size_id: 'midi', minimum_quantity: null },
        { size_id: 'jumbo', minimum_quantity: 5 },
      ],
    }),
  )
})

it('leaves the minimums to who manages the brand', async () => {
  const { user } = openProducts('/products/first', 'distribution')
  await user.click(await screen.findByRole('tab', { name: 'Stok' }))
  expect(await screen.findByRole('list', { name: 'Batas minimum' })).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Atur batas minimum' }),
  ).not.toBeInTheDocument()
})
