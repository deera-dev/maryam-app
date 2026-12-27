import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openSalaries } from '../../../tests/fake-salaries'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('records an advance for a staff member', async () => {
  const { server, user } = openSalaries('/staff-advances')
  const list = await screen.findByRole('list', { name: 'Kasbon staf' })
  expect(list).toHaveTextContent('Rina Contoh')
  expect(list).toHaveTextContent('Rp 200.000')
  await user.click(screen.getByRole('link', { name: 'Catat kasbon staf' }))
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih akun kasnya.')).toBeVisible()
  await user.click(screen.getByLabelText('Staf'))
  await user.click(await screen.findByRole('button', { name: 'Rina Contoh' }))
  expect(await screen.findByText('Sisa kasbon sekarang Rp 200.000.')).toBeVisible()
  await user.type(screen.getByLabelText('Jumlah'), '100000')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Kas contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('list', { name: 'Kasbon staf' })).toBeVisible()
  expect(server.lastBody('record_staff_cash_advance')).toMatchObject({
    staff_id: 'rina',
    kind: 'advance',
    amount: 100_000,
    cash_account_id: 'cash',
  })
})

it('lets only an owner write an advance off, without cash', async () => {
  const { server, user } = openSalaries(
    '/staff-advances/new?staff=rina',
    'admin',
    [],
    true,
  )
  await user.selectOptions(await screen.findByLabelText('Jenis'), 'Dihapuskan')
  expect(screen.queryByLabelText('Dibayar dari')).toBeNull()
  await user.type(screen.getByLabelText('Jumlah'), '5000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await screen.findByRole('list', { name: 'Kasbon staf' })
  expect(server.lastBody('record_staff_cash_advance')).toMatchObject({
    kind: 'write_off',
  })
  expect(server.lastBody('record_staff_cash_advance')).not.toHaveProperty(
    'cash_account_id',
  )
})

it('opens the book from the list and voids an advance', async () => {
  const { server, user } = openSalaries('/staff-advances')
  const list = await screen.findByRole('list', { name: 'Kasbon staf' })
  await user.click(within(list).getByRole('link'))
  const book = await screen.findByRole('list', { name: 'Buku kasbon' })
  expect(book).toHaveTextContent('Dipotong dari gaji')
  expect(within(book).getByRole('link', { name: 'NT-2612-0001' })).toBeVisible()
  await user.click(within(book).getByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah tulis')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Alasan: Salah tulis')).toBeVisible()
  expect(server.lastBody('void_staff_cash_advance')).toEqual({
    cash_advance_movement_id: 'lent',
    reason: 'Salah tulis',
  })
})

it('narrows and sorts the book of one person', async () => {
  const { server, user } = openSalaries('/salaries/staff/rina?tab=advances')
  await screen.findByRole('list', { name: 'Buku kasbon' })
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Pelunasan' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-25')
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_staff_cash_advance_movements')).toMatchObject({
      staff_id: 'rina',
      only_kinds: ['repayment'],
      occurred_from: '2026-12-01',
      occurred_until: '2026-12-25',
    }),
  )
})

it('records a fine with its reason', async () => {
  const { server, user } = openSalaries('/salary-adjustments/new?staff=rina')
  await user.click(await screen.findByLabelText('Denda'))
  await user.type(screen.getByLabelText('Jumlah'), '15000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Tulis alasannya/)).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Ganti barang')
  await user.selectOptions(screen.getByLabelText('Jenis potongan'), 'Ganti barang rusak')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('list', { name: 'Bonus dan denda staf' })).toBeVisible()
  expect(server.lastBody('record_salary_adjustment')).toMatchObject({
    staff_id: 'rina',
    direction: 'deduction',
    kind_id: 'damage',
    amount: 15_000,
    reason: 'Ganti barang',
  })
})

it('voids a bonus that still waits, and not one on a slip', async () => {
  const { server, state, user } = openSalaries('/salary-adjustments')
  const list = await screen.findByRole('list', { name: 'Bonus dan denda staf' })
  expect(list).toHaveTextContent('+ Rp 100.000')
  await user.click(within(list).getByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah orang')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Alasan: Salah orang')).toBeVisible()
  expect(server.lastBody('void_salary_adjustment')).toMatchObject({
    reason: 'Salah orang',
  })

  state.adjustment = 'used'
  user.history.push('/staff-advances')
  await screen.findByRole('list', { name: 'Kasbon staf' })
  user.history.push('/salary-adjustments')
  expect(await screen.findByRole('link', { name: 'NT-2612-0001' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull()
})

it('narrows bonuses and fines by day', async () => {
  const { server, user } = openSalaries('/salary-adjustments')
  await screen.findByRole('list', { name: 'Bonus dan denda staf' })
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  const directions = within(sheet.getByRole('group', { name: 'Bonus atau denda' }))
  await user.click(directions.getByRole('checkbox', { name: 'Denda' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-25')
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_salary_adjustments')).toMatchObject({
      only_directions: ['deduction'],
      occurred_from: '2026-12-01',
      occurred_until: '2026-12-25',
    }),
  )
})
