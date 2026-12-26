import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFinance } from '../../../tests/fake-finance'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('lists the categories and tells which fill themselves in', async () => {
  const { user } = openFinance('/finance/categories')
  const list = await screen.findByRole('list', { name: 'Kategori uang' })
  expect(list).toHaveTextContent('Listrik dan airUang keluar · Biaya usaha')
  expect(list).toHaveTextContent('Upah boronganUang keluar · Terisi sendiri')
  await user.click(screen.getByRole('link', { name: /^Upah borongan/ }))
  expect(await screen.findByText(/^Kategori ini terisi sendiri/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Arsipkan' })).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Bukan biaya')).not.toBeInTheDocument()
})

it('adds a category', async () => {
  const { server, user } = openFinance('/finance/categories/new')
  await user.type(await screen.findByLabelText('Nama kategori'), 'Jual sisa kain')
  await user.click(screen.getByLabelText('Uang masuk'))
  expect(screen.queryByLabelText('Bukan biaya')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_cash_category')).toMatchObject({
      name: 'Jual sisa kain',
      kind: 'money_in',
      is_business_expense: false,
    }),
  )
})

it('changes a category and archives it', async () => {
  const { server, user } = openFinance('/finance/categories/power')
  await user.click(await screen.findByLabelText('Bukan biaya'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_cash_category')).toMatchObject({
      cash_category_id: 'power',
      is_business_expense: false,
    }),
  )
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_cash_category_archived')).toEqual({
      cash_category_id: 'power',
      archived: true,
    }),
  )
})
