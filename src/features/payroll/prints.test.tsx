import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { openPayroll } from '../../../tests/fake-payroll'
import { bookRange, readBookSearch } from './book-search'

it('prints the recap of the week with pieces per level and day', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  const { user } = openPayroll('/print/payroll/2026-12-26/recap')
  const sheet = within(
    await screen.findByRole('article', { name: 'Rekap setoran, Sabtu 26 Des 2026' }),
  )
  const rows = sheet.getAllByRole('row').map((row) => row.textContent)
  expect(rows[1]).toContain('29 · SariS6')
  expect(rows[2]).toBe('M9920.000')
  expect(rows[4]).toContain('Total15')
  await user.click(screen.getByRole('button', { name: 'Cetak' }))
  expect(print).toHaveBeenCalledOnce()
  print.mockRestore()
})

it('prints a slip that folds long extras into one line', async () => {
  const { state, user } = openPayroll('/')
  state.status = 'unpaid'
  state.repayment = 2000
  user.history.push('/print/payroll/2026-12-26/slips?slip=slip')
  const slip = await screen.findByRole('region', { name: '29 · Sari' })
  expect(slip).toHaveTextContent('Upah S, 6 pcsRp 10.000')
  expect(slip).toHaveTextContent('Potongan: Contoh 0-Rp 1.000')
  expect(slip).toHaveTextContent('3 lainnyaRp 3.000')
  expect(slip).toHaveTextContent('Potong kasbon-Rp 2.000')
  expect(slip).toHaveTextContent('DibayarRp 35.000')
  expect(slip).toHaveTextContent('Bank Contoh 000111222, Atas nama Sari')
})

it('has no slips before the week is locked', async () => {
  openPayroll('/print/payroll/2026-12-26/slips')
  expect(
    await screen.findByText('Belum ada nota minggu ini. Kunci upahnya dulu.'),
  ).toBeVisible()
})

it('prints a book over several pages and changes its dates', async () => {
  const { server, user } = openPayroll('/cash-advances/sari')
  await user.click(await screen.findByRole('link', { name: 'Cetak buku' }))
  const pages = await screen.findAllByRole('article', { name: '29 · Sari' })
  expect(pages).toHaveLength(2)
  expect(pages[0]).toHaveTextContent('Sisa sebelumnya20.000')
  expect(pages[1]).toHaveTextContent('Total01.230.0005.00015.000')
  const from = screen.getByLabelText('Dari tanggal')
  fireEvent.change(from, { target: { value: '2026-01-01' } })
  await waitFor(() =>
    expect(server.lastBody('list_worker_books')).toMatchObject({
      only_worker_id: 'sari',
      first_day: '2026-01-01',
    }),
  )
})

it('downloads the transfers of locked slips', async () => {
  const { state, user } = openPayroll('/')
  state.status = 'unpaid'
  const made: Blob[] = []
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: (file: Blob) => {
        made.push(file)
        return 'blob:transfers'
      },
      revokeObjectURL: vi.fn(),
    }),
  )
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => {})
  user.history.push('/payroll')
  await user.click(await screen.findByRole('button', { name: 'Unduh daftar transfer' }))
  expect(click).toHaveBeenCalledOnce()
  expect(await made[0]?.text()).toContain(
    "NT-2612-0001;29;Sari;Bank Contoh;'000111222;Sari;37000;Belum dibayar",
  )
  click.mockRestore()
})

it('reads the dates of a book safely', () => {
  expect(readBookSearch({ worker: 'sari', from: 'x', until: '2026-12-26' })).toEqual({
    worker: 'sari',
    until: '2026-12-26',
  })
  expect(bookRange({ from: '2026-12-26', until: '2026-12-01' })).toEqual({
    from: '2026-12-01',
    until: '2026-12-26',
  })
  expect(bookRange({}, '2026-12-25')).toEqual({ from: '2026-06-27', until: '2026-12-26' })
})
