import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openSalaries, salaryMonth } from '../../../tests/fake-salaries'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'
import { formatMonth, monthInPath, moveMonth, readMonth } from './salary-month'

beforeEach(showCards)

const month = formatMonth(salaryMonth)

it.each([
  ['finance', []],
  ['cashier', ['view_salary']],
] as const)('keeps every salary page shut for %s with %j', async (role, permissions) => {
  const { server, user } = openSalaries('/salaries', role, [...permissions])
  const pages = [
    ['/salaries', 'Gaji staf'],
    ['/salaries/staff/rina', 'Gaji staf'],
    ['/salaries/staff/rina/parts', 'Komponen gaji'],
    ['/salaries/slips/slip', 'Slip gaji'],
    ['/staff-advances', 'Kasbon staf'],
    ['/staff-advances/new', 'Catat kasbon staf'],
    ['/salary-adjustments', 'Bonus dan denda staf'],
    ['/salary-adjustments/new', 'Catat bonus atau denda staf'],
    [`/print/salaries/${monthInPath(salaryMonth)}`, 'Slip gaji'],
  ] as const
  for (const [path, title] of pages) {
    user.history.push(path)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: title })).toBeVisible()
      expect(screen.getByText('Belum ada izin lihat gaji. Minta ke owner.')).toBeVisible()
    })
  }
  const asked = server.requests.filter(({ path }) => /salar|staff_cash/.test(path))
  expect(asked).toEqual([])
})

it('lets an owner in without the permission', async () => {
  openSalaries('/salaries', 'cashier', [], true)
  expect(await screen.findByRole('list', { name: 'Gaji staf' })).toBeVisible()
})

it('shows what everyone receives this month and moves between months', async () => {
  const { server, user } = openSalaries('/salaries')
  const list = await screen.findByRole('list', { name: 'Gaji staf' })
  expect(list).toHaveTextContent('Rina Contoh')
  expect(list).toHaveTextContent('bonus Rp 100.000 · potong kasbon Rp 50.000')
  expect(list).toHaveTextContent('Rp 3.500.000')
  expect(list).toHaveTextContent('Belum diatur')
  expect(screen.getByText('Total gaji 1 staf')).toBeVisible()

  await user.click(screen.getByRole('link', { name: 'Bulan sebelumnya' }))
  expect(await screen.findByText(formatMonth(moveMonth(salaryMonth, -1)))).toBeVisible()
  expect(server.lastBody('list_salaries')).toMatchObject({
    month: moveMonth(salaryMonth, -1),
  })
  await user.click(screen.getByRole('link', { name: 'Bulan berikutnya' }))
  expect(await screen.findByText(month)).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Bulan berikutnya' })).toBeNull()
})

it('compares the parts of every salary in a table', async () => {
  localStorage.clear()
  openSalaries('/salaries')
  const { rows } = await tableShown('Gaji staf')
  expect(rows[1]?.cells).toEqual([
    '3.000.000',
    '500.000',
    '100.000',
    '50.000',
    '50.000',
    '3.500.000',
  ])
})

it('filters by status and store', async () => {
  const { server, user } = openSalaries('/salaries')
  await screen.findByRole('list', { name: 'Gaji staf' })
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Belum dibayar' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Toko contoh' }))
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_salaries')).toMatchObject({
      only_statuses: ['unpaid'],
      only_location_ids: ['store'],
    }),
  )
})

it('changes the payday', async () => {
  const { server, user } = openSalaries('/salaries')
  await user.click(
    await screen.findByRole('button', { name: 'Gajian hari terakhir bulan itu' }),
  )
  const sheet = within(await screen.findByRole('dialog', { name: 'Tanggal gajian' }))
  await user.selectOptions(sheet.getByLabelText('Tanggal gajian'), 'Tanggal 25')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('button', { name: 'Gajian tanggal 25' })).toBeVisible()
  expect(server.lastBody('set_pay_day')).toMatchObject({ pay_day: 25 })
})

it('reads only a real month from the address', () => {
  expect(readMonth('2026-12')).toBe('2026-12-01')
  expect(readMonth('2026-13')).toBeNull()
  expect(readMonth(undefined)).toBeNull()
  expect(moveMonth('2026-12-01', 1)).toBe('2027-01-01')
})

it('opens the unpaid salaries from what waits', async () => {
  const { server, user } = openSalaries('/')
  server.state.waiting = [{ kind: 'unpaid_salary', amount: 1 }]
  await user.click(await screen.findByRole('link', { name: '1 staf belum digaji' }))
  const list = await screen.findByRole('list', { name: 'Gaji staf' })
  await waitFor(() => expect(list).not.toHaveTextContent('Budi Contoh'))
  expect(list).toHaveTextContent('Rina Contoh')
})
