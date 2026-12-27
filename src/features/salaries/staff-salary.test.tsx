import { screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { openSalaries, salaryMonth } from '../../../tests/fake-salaries'
import { formatMonth, monthInPath, moveMonth } from './salary-month'

const month = formatMonth(salaryMonth)
const inPath = monthInPath(salaryMonth)

it('sets the parts of a salary and shows their total', async () => {
  const { server, user } = openSalaries('/salaries/staff/budi')
  expect(await screen.findByText('Gajinya belum diatur untuk bulan ini.')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Atur gaji' }))
  await user.type(await screen.findByLabelText('Gaji pokok'), '1000000')
  await user.click(screen.getByRole('button', { name: 'Tambah tunjangan' }))
  const allowances = within(screen.getByRole('group', { name: 'Tunjangan' }))
  await user.type(allowances.getByLabelText('Nama'), 'Uang makan')
  await user.click(screen.getByRole('button', { name: 'Tambah potongan' }))
  const deductions = within(screen.getByRole('group', { name: 'Potongan tetap' }))
  await user.type(deductions.getByLabelText('Jumlah'), '50000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(
    await screen.findAllByText('Lengkapi nama dan jumlahnya, atau hapus barisnya.'),
  ).toHaveLength(2)

  await user.type(allowances.getByLabelText('Jumlah'), '300000')
  await user.type(deductions.getByLabelText('Nama'), 'Iuran')
  expect(screen.getByText('Rp 1.250.000 per bulan')).toBeVisible()
  await user.selectOptions(
    screen.getByLabelText('Berlaku mulai'),
    formatMonth(moveMonth(salaryMonth, 1)),
  )
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('heading', { name: 'Budi Contoh' })).toBeVisible()
  expect(server.lastBody('save_salary_components')).toMatchObject({
    staff_id: 'budi',
    starts_month: moveMonth(salaryMonth, 1),
    components: [
      { kind: 'base', label: null, amount: 1_000_000 },
      { kind: 'allowance', label: 'Uang makan', amount: 300_000 },
      { kind: 'fixed_deduction', label: 'Iuran', amount: 50_000 },
    ],
  })
})

it('starts from the parts of today and refuses deductions above the salary', async () => {
  const { server, user } = openSalaries('/salaries/staff/rina/parts')
  const base = await screen.findByLabelText('Gaji pokok')
  expect(base).toHaveValue('Rp 3.000.000')
  await user.click(screen.getByRole('button', { name: 'Hapus Uang makan' }))
  await user.clear(base)
  await user.type(base, '10000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(
    await screen.findByText('Potongan tetapnya lebih besar dari gajinya.'),
  ).toBeVisible()
  expect(server.sent('/rest/v1/rpc/save_salary_components')).toHaveLength(0)
})

it('explains one salary and pays it from there', async () => {
  const { server, state, user } = openSalaries('/')
  Object.assign(state, {
    nextChange: moveMonth(salaryMonth, 1),
    items: [
      { id: 'base', kind: 'base', label: null, amount: 3_550_000, fits: true },
      { id: 'fine', kind: 'deduction', label: 'Barang', amount: 9_000_000, fits: false },
    ],
  })
  user.history.push(`/salaries/staff/rina?month=${inPath}`)
  expect(await screen.findByText('Barang (menunggu gaji berikutnya)')).toBeVisible()
  expect(
    screen.getByText(`Gajinya berubah mulai ${formatMonth(moveMonth(salaryMonth, 1))}.`),
  ).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Bayar gaji' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.selectOptions(await sheet.findByLabelText('Dibayar dari'), 'Kas contoh')
  await user.click(sheet.getByRole('button', { name: 'Bayar gaji' }))
  await user.click(await screen.findByRole('link', { name: 'Buka slip' }))
  expect(await screen.findByRole('heading', { name: `Gaji ${month}` })).toBeVisible()
  expect(server.sent('/rest/v1/rpc/pay_salaries')).toHaveLength(1)
})

it('keeps showing how much was paid', async () => {
  const { state, user } = openSalaries('/')
  state.rina = 'paid'
  user.history.push(`/salaries/staff/rina?month=${inPath}`)
  expect(await screen.findByRole('link', { name: 'Buka slip' })).toBeVisible()
  expect(screen.getByRole('definition')).toHaveTextContent(/^Rp.3\.500\.000$/)
})

it('shows a paid slip and voids it with a reason', async () => {
  const { server, state, user } = openSalaries('/')
  state.rina = 'paid'
  user.history.push('/salaries/staff/rina')
  await user.click(await screen.findByRole('tab', { name: 'Slip gaji' }))
  await user.click(await screen.findByRole('link', { name: /NT-2612-0001/ }))
  expect(await screen.findByText('Dibayar 24 Des 2026 dari Kas contoh.')).toBeVisible()
  expect(screen.getByText('Lembur')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batalkan pembayaran' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah orang')
  await user.click(sheet.getByRole('button', { name: 'Batalkan pembayaran' }))
  expect(await screen.findByText(/Salah orang/)).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Cetak slip' })).toBeNull()
  expect(server.lastBody('void_salary_payment')).toEqual({
    salary_payment_id: 'slip',
    reason: 'Salah orang',
  })
})

it('prints the slips of a month and only one when asked', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  const { state, user } = openSalaries('/')
  state.rina = 'paid'
  user.history.push(`/print/salaries/${inPath}`)
  const slip = await screen.findByRole('region', { name: 'Rina Contoh' })
  expect(slip).toHaveTextContent('NT-2612-0001')
  expect(slip).toHaveTextContent('Gaji pokokRp 3.000.000')
  expect(slip).toHaveTextContent('Iuran-Rp 50.000')
  expect(slip).toHaveTextContent('Potong kasbon-Rp 50.000')
  expect(slip).toHaveTextContent('DiterimaRp 3.500.000')
  await user.click(screen.getByRole('button', { name: 'Cetak' }))
  expect(print).toHaveBeenCalledOnce()
  print.mockRestore()

  user.history.push(`/print/salaries/${inPath}?slip=gone`)
  expect(await screen.findByText('Belum ada gaji yang dibayar.')).toBeVisible()
})

it.each([
  ['/salaries/staff/nobody', 'Staf ini tidak ada'],
  ['/salaries/staff/nobody/parts', 'Staf ini tidak ada'],
  ['/salaries/slips/nothing', 'Data ini tidak ada'],
])('says so when nothing is at %s', async (path, title) => {
  openSalaries(path)
  expect(await screen.findByRole('heading', { name: title })).toBeVisible()
  const page = within(screen.getByRole('main'))
  expect(page.getAllByRole('link', { name: 'Gaji staf' })).not.toHaveLength(0)
})
