import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openPayroll } from '../../../tests/fake-payroll'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('records an advance that is paid with the wage, or handed over now', async () => {
  const { server, user } = openPayroll('/cash-advances')
  const list = await screen.findByRole('list', { name: 'Kasbon' })
  expect(list).toHaveTextContent('29 · Sari')
  expect(list).toHaveTextContent('Rp 25.000')

  await user.click(screen.getByRole('link', { name: 'Catat kasbon' }))
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih pekerjanya.')).toBeVisible()
  expect(screen.getByText('Isi jumlahnya.')).toBeVisible()

  await user.click(screen.getByLabelText('Pekerja'))
  await user.click(await screen.findByRole('button', { name: '29 · Sari' }))
  expect(await screen.findByText('Sisa kasbon sekarang Rp 25.000.')).toBeVisible()
  await user.type(screen.getByLabelText('Jumlah'), '50000')
  await user.click(screen.getByLabelText('Sekarang'))
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Pilih')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih akun kasnya.')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Kas contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('list', { name: 'Kasbon' })).toBeVisible()
  expect(server.lastBody('record_cash_advance')).toMatchObject({
    worker_id: 'sari',
    kind: 'advance',
    amount: 50_000,
    cash_account_id: 'cash',
  })
})

it('leaves out the cash account when the advance waits for the wage', async () => {
  const { server, user } = openPayroll('/cash-advances/new?worker=sari')
  expect(await screen.findByText('29 · Sari')).toBeVisible()
  await user.type(screen.getByLabelText('Jumlah'), '50000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('list', { name: 'Kasbon' })).toBeVisible()
  expect(server.lastBody('record_cash_advance')).not.toHaveProperty('cash_account_id')
})

it('offers old and forgiven advances to an owner only', async () => {
  openPayroll('/cash-advances/new', 'sewing', true)
  const kinds = within(await screen.findByLabelText('Jenis'))
  expect(kinds.getByRole('option', { name: 'Sisa kasbon lama' })).toBeInTheDocument()
  expect(kinds.getByRole('option', { name: 'Dihapuskan' })).toBeInTheDocument()
})

it('shows the book and voids a mistake', async () => {
  const { server, user } = openPayroll('/cash-advances/sari')
  const book = await screen.findByRole('list', { name: 'Buku kasbon' })
  expect(book).toHaveTextContent('Pelunasan')
  expect(book).toHaveTextContent('NT-2612-0001')
  expect(book).toHaveTextContent('menunggu upah Sabtu')

  await user.click(within(book).getByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah tulis')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Alasan: Salah tulis')).toBeVisible()
  expect(server.lastBody('void_cash_advance')).toEqual({
    cash_advance_movement_id: 'lent',
    reason: 'Salah tulis',
  })
})

it('narrows and sorts the book of one worker', async () => {
  const { server, user } = openPayroll('/cash-advances/sari')
  await screen.findByRole('list', { name: 'Buku kasbon' })
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Pelunasan' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-25')
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await user.click(await screen.findByRole('button', { name: 'Urutkan: Terbaru' }))
  await user.click(await screen.findByRole('button', { name: 'Jumlah terbesar' }))
  await waitFor(() =>
    expect(server.lastBody('list_cash_advance_movements')).toMatchObject({
      only_kinds: ['repayment'],
      occurred_from: '2026-12-01',
      occurred_until: '2026-12-25',
      sort: 'amount',
    }),
  )
})
