import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { messages } from '@/shared/messages'
import { openPayroll } from '../../../tests/fake-payroll'
import { thisPayday } from './payday'

const payday = thisPayday()

it('locks the week, marks it paid, and shows the numbers on the way', async () => {
  const { server, user } = openPayroll('/payroll')
  expect(await screen.findByText('Total untuk 1 pekerja')).toBeVisible()
  const list = await screen.findByRole('list', { name: 'Bayar upah' })
  expect(list).toHaveTextContent('29 · Sari')
  expect(list).toHaveTextContent('15 pcs · kasbon baru Rp 5.000')
  expect(list).toHaveTextContent('Rp 37.000')
  expect(list).toHaveTextContent('Belum dikunci')

  await user.click(screen.getByRole('button', { name: 'Kunci upah minggu ini' }))
  const lock = within(await screen.findByRole('dialog'))
  expect(
    lock.getByText(/Upah 1 pekerja sampai Sabtu .* totalnya Rp 37.000/),
  ).toBeVisible()
  await user.click(lock.getByRole('button', { name: 'Kunci upah minggu ini' }))
  expect(await screen.findByText('Belum dibayar')).toBeVisible()
  expect(server.lastBody('close_payroll')).toEqual({
    brand_id: expect.any(String),
    pays_on: payday,
  })

  await user.click(await screen.findByRole('button', { name: 'Tandai sudah dibayar' }))
  const pay = within(await screen.findByRole('dialog'))
  await user.clear(pay.getByLabelText('Tanggal bayar'))
  await user.click(pay.getByRole('button', { name: 'Sudah dibayar' }))
  expect(await pay.findByText('Pilih hari ini atau sebelumnya.')).toBeVisible()
  await user.type(pay.getByLabelText('Tanggal bayar'), '2026-12-20')
  await user.click(pay.getByRole('button', { name: 'Sudah dibayar' }))
  expect(await screen.findByText('Dibayar')).toBeVisible()
  expect(server.lastBody('pay_wages')).toEqual({
    wage_payment_ids: ['slip'],
    cash_account_id: 'cash',
    paid_on: '2026-12-20',
  })
})

it('walks through the weeks', async () => {
  const { server, user } = openPayroll('/payroll/2026-12-19')
  expect(await screen.findByText('Sabtu 19 Des 2026')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Minggu sebelumnya' }))
  expect(await screen.findByText('Sabtu 12 Des 2026')).toBeVisible()
  await waitFor(() =>
    expect(server.lastBody('list_payroll')).toMatchObject({ pays_on: '2026-12-12' }),
  )
  await user.click(screen.getByRole('link', { name: 'Minggu berikutnya' }))
  expect(await screen.findByText('Sabtu 19 Des 2026')).toBeVisible()
})

it('changes the repayment of one worker and locks only that wage', async () => {
  const { server, user } = openPayroll(`/payroll/${payday}`)
  await user.click(await screen.findByRole('link', { name: /29 · Sari/ }))
  expect(await screen.findByText('Upah jahit')).toBeVisible()
  const items = await screen.findByRole('list', { name: 'Rincian' })
  expect(items).toHaveTextContent('15 × Rp 2.000')
  expect(items).toHaveTextContent('Potongan rusak · KJ-2612-0002')
  expect(items).toHaveTextContent('menunggu upah berikutnya')

  const field = screen.getByLabelText('Potong kasbon')
  await user.type(field, '30000')
  expect(await screen.findByText('Paling banyak Rp 25.000.')).toBeVisible()
  await user.clear(field)
  await user.type(field, '10000')
  await user.click(screen.getByRole('button', { name: 'Simpan potongan kasbon' }))
  expect(await screen.findByText('Rp 27.000')).toBeVisible()
  expect(server.lastBody('plan_repayment')).toEqual({
    brand_id: expect.any(String),
    worker_id: 'sari',
    pays_on: payday,
    amount: 10_000,
  })

  await user.click(screen.getByRole('button', { name: 'Kunci upahnya sekarang' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.click(sheet.getByRole('button', { name: 'Kunci upahnya sekarang' }))
  expect(await screen.findByText('Belum dibayar')).toBeVisible()
  expect(server.lastBody('close_payroll')).toMatchObject({ worker_ids: ['sari'] })
})

it('takes back a payment, then opens the slip again', async () => {
  const { server, state, user } = openPayroll('/')
  state.status = 'paid'
  user.history.push('/payroll/slips/slip')
  expect(await screen.findByText('NT-2612-0001')).toBeVisible()
  expect(screen.getByText(/Dibayar 25 Des 2026 dari Kas contoh/)).toBeVisible()
  expect(screen.getByText('Bank Contoh 000111222')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Batalkan pembayaran' }))
  const undo = within(await screen.findByRole('dialog'))
  await user.type(undo.getByLabelText('Alasan'), 'Transfer gagal')
  await user.click(undo.getByRole('button', { name: 'Batalkan pembayaran' }))
  await user.click(await screen.findByRole('button', { name: 'Buka nota' }))
  const open = within(await screen.findByRole('dialog'))
  await user.type(open.getByLabelText('Alasan'), 'Salah tingkat')
  await user.click(open.getByRole('button', { name: 'Buka nota' }))
  expect(await screen.findByText(/Alasan: Salah tingkat/)).toBeVisible()
  expect(server.lastBody('undo_wage_paid')).toEqual({
    wage_payment_id: 'slip',
    reason: 'Transfer gagal',
  })
  expect(screen.queryByRole('button', { name: 'Buka nota' })).toBeNull()
})

it('lets finance pay but not lock', async () => {
  openPayroll('/payroll', 'finance')
  expect(await screen.findByText('Total untuk 1 pekerja')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Kunci upah minggu ini' })).toBeNull()
})

it('stays closed for other staff', async () => {
  openPayroll('/payroll', 'cashier')
  expect(await screen.findByText(messages.error.notAllowed)).toBeVisible()
})

it('plans the repayments of everyone at once', async () => {
  const { server, user } = openPayroll(`/payroll/${payday}`)
  await user.click(await screen.findByRole('button', { name: 'Potong kasbon 1 pekerja' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Potong kasbon' }))
  const field = sheet.getByLabelText('29 · Sari')
  expect(field).toHaveAccessibleDescription('Sisa kasbon Rp 25.000. Upahnya Rp 32.000.')
  await user.type(field, '30000{Enter}')
  expect(field).toHaveAccessibleDescription('Paling banyak Rp 25.000.')
  expect(server.sent('/rest/v1/rpc/plan_repayment')).toHaveLength(0)

  await user.clear(field)
  await user.type(field, '5000')
  expect(sheet.getByText('Dipotong Rp 5.000')).toBeVisible()
  await user.keyboard('{Enter}')
  expect(await screen.findByText('Potongan kasbon disimpan')).toBeVisible()
  expect(server.lastBody('plan_repayment')).toMatchObject({
    worker_id: 'sari',
    pays_on: payday,
    amount: 5000,
  })
})

it('remembers which cash account the wages came from', async () => {
  const { server, user } = openPayroll(`/payroll/${payday}`)
  server.state.answers['GET /rest/v1/cash_accounts'] = () => [
    ['Kas contoh', 'Rekening contoh'].map((name) => ({
      id: name,
      name,
      archived_at: null,
    })),
  ]
  const lock = async () => {
    await user.click(await screen.findByRole('button', { name: 'Kunci upah minggu ini' }))
    const sheet = within(await screen.findByRole('dialog'))
    await user.click(sheet.getByRole('button', { name: 'Kunci upah minggu ini' }))
  }
  await lock()
  await user.click(await screen.findByRole('button', { name: 'Tandai sudah dibayar' }))
  expect(await screen.findByLabelText('Dibayar dari')).toHaveValue('')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.click(screen.getByRole('button', { name: 'Sudah dibayar' }))
  expect(await screen.findByText('Pembayaran dicatat')).toBeVisible()

  server.state.answers['POST /rest/v1/rpc/undo_wage_paid']?.(
    {} as never,
    new URLSearchParams(),
  )
  user.history.push('/')
  await screen.findByRole('heading', { name: 'Halo, Rina' })
  user.history.push(`/payroll/${payday}`)
  await user.click(await screen.findByRole('button', { name: 'Tandai sudah dibayar' }))
  expect(await screen.findByLabelText('Dibayar dari')).toHaveValue('Rekening contoh')
})
