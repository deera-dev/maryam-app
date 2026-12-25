import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openPayroll } from '../../../tests/fake-payroll'
import { thisPayday } from './payday'

const payday = thisPayday()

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
