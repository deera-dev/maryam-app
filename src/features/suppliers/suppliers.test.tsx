import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { debtAnswers } from '../../../tests/fake-debts'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const sample = (debt: number | null = null) => ({
  id: 'cotton',
  name: 'Toko Kain',
  phone: '0812 0000 0001' as string | null,
  address: null,
  debt,
  archived_at: null as string | null,
})

it('shows the warehouse suppliers without what is owed', async () => {
  fakeMasters('suppliers', [sample()], { roles: ['fabric_warehouse'] })
  const user = openApp('/')
  const [link] = await screen.findAllByRole('link', { name: 'Supplier' })
  if (link) await user.click(link)
  expect(await namesShown('Supplier')).toEqual(['Toko Kain0812 0000 0001'])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  expect(sheet.queryByText('Punya tempo')).not.toBeInTheDocument()
})

it('lets finance look for suppliers who are owed money', async () => {
  const server = fakeMasters('suppliers', [sample(1_440_000)], { roles: ['finance'] })
  const user = openApp('/suppliers')
  expect(await namesShown('Supplier')).toEqual([
    'Toko Kain0812 0000 0001 · Tempo Rp 1.440.000',
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Punya tempo' }))
  await waitFor(() =>
    expect(server.lastBody('list_suppliers')).toMatchObject({
      only_with_debt: true,
      sort: 'name',
    }),
  )
})

it('adds a supplier', async () => {
  const server = fakeMasters('suppliers', [sample()])
  const user = openApp('/suppliers')
  await user.click(await screen.findByRole('link', { name: 'Tambah supplier' }))
  await user.type(await screen.findByLabelText('Nama supplier'), 'Toko Renda')
  await user.type(screen.getByLabelText('Nomor HP'), '12')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Nomor HP')).toHaveAccessibleDescription(
      /Tulis nomor HP yang lengkap/,
    ),
  )
  await user.clear(screen.getByLabelText('Nomor HP'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(server.lastBody('save_supplier')).toMatchObject({
    name: 'Toko Renda',
    phone: '',
  })
})

it('shows finance each debt with its due date', async () => {
  const server = fakeMasters('suppliers', [sample(500)], { roles: ['finance'] })
  Object.assign(server.state.answers, debtAnswers())
  const user = openApp('/suppliers/cotton')
  await user.click(await screen.findByRole('tab', { name: 'Tempo' }))
  const [, far] = await namesShown('Tempo')
  expect(far).toBe('Toko KainRp 700.000BL-2612-0002 · jatuh tempo 15 Jan 2099Bayar')
  expect(server.lastBody('list_payables')).toMatchObject({
    only_supplier_ids: ['cotton'],
  })
})

it('keeps the debts of a supplier from others, and archives', async () => {
  const server = fakeMasters('suppliers', [sample()])
  const user = openApp('/suppliers/cotton')
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_supplier_archived')).toEqual({
      supplier_id: 'cotton',
      archived: true,
    }),
  )
  expect(screen.queryByRole('tab', { name: 'Tempo' })).not.toBeInTheDocument()
})

it('is closed to a cashier', async () => {
  fakeMasters('suppliers', [sample()], { roles: ['cashier'] })
  openApp('/suppliers')
  expect(await screen.findByText(/Belum ada izin untuk ini/)).toBeVisible()
})
