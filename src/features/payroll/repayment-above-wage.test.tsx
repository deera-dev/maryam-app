import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openPayroll } from '../../../tests/fake-payroll'
import { thisPayday } from './payday'
import { checkRepayment } from './repayment-limits'
import { splitTransfers } from './split-transfers'

const payday = thisPayday()
const planPath = '/rest/v1/rpc/plan_repayment'

it('knows what a worker still has to bring', () => {
  const line = {
    sewing_wage: 30_000,
    additions: 3000,
    deductions: 1000,
    new_advances: 5000,
    repayment: 0,
    balance_after: 100_000,
  }
  expect(checkRepayment(line, 32_000)).toEqual({ isAbove: false })
  expect(checkRepayment(line, 36_000).warning).toBe(
    'Lebih Rp 4.000 dari upahnya, diambil dari kasbon barunya.',
  )
  expect(checkRepayment(line, 50_000).warning).toBe(
    'Lebih dari upahnya. Pekerja menyetor Rp 13.000 ke kas.',
  )
  expect(checkRepayment(line, 100_001)).toEqual({
    error: 'Paling banyak Rp 100.000.',
    isAbove: false,
  })
  expect(
    splitTransfers([
      { transfer_amount: 50_000 },
      { transfer_amount: -13_000 },
      { transfer_amount: 0 },
    ]),
  ).toEqual({ paid: 50_000, brought: 13_000, bringers: 1 })
})

it('asks once before taking more than the wage, then records the money coming in', async () => {
  const { server, state, user } = openPayroll(`/payroll/${payday}/sari`)
  state.owed = 100_000
  const field = await screen.findByLabelText('Potong kasbon')
  await user.type(field, '50000{Enter}')
  expect(field).toHaveAccessibleDescription(
    'Lebih dari upahnya. Pekerja menyetor Rp 13.000 ke kas.',
  )
  expect(server.sent(planPath)).toHaveLength(0)
  await user.type(field, '{Backspace}1')
  await user.click(screen.getByRole('button', { name: 'Simpan potongan kasbon' }))
  expect(server.sent(planPath)).toHaveLength(0)
  await user.clear(field)
  await user.type(field, '50000')
  await user.click(screen.getByRole('button', { name: 'Simpan potongan kasbon' }))
  await user.click(screen.getByRole('button', { name: 'Ya, tetap potong' }))
  expect(await screen.findByText('Disetor pekerja')).toBeVisible()
  expect(server.lastBody('plan_repayment')).toMatchObject({
    amount: 50_000,
    is_confirmed: true,
  })

  await user.click(screen.getByRole('button', { name: 'Kunci upahnya sekarang' }))
  const lock = within(await screen.findByRole('dialog'))
  expect(lock.getByText(/^1 pekerja menyetor Rp 13.000 ke kas/)).toBeVisible()
  await user.click(lock.getByRole('button', { name: 'Kunci upahnya sekarang' }))
  await user.click(await screen.findByRole('button', { name: 'Tandai sudah disetor' }))
  const bring = within(await screen.findByRole('dialog'))
  expect(bring.getByText(/Rp 13.000 masuk ke kas/)).toBeVisible()
  expect(bring.getByLabelText('Masuk ke kas')).toHaveValue('cash')
  await user.click(bring.getByRole('button', { name: 'Sudah disetor' }))
  expect(await screen.findByText('Pembayaran dicatat')).toBeVisible()

  user.history.push('/payroll/slips/slip')
  expect(await screen.findByText(/^Disetor 25 Des 2026 ke Kas contoh/)).toBeVisible()
})

it('asks once for everyone in the list', async () => {
  const { server, state, user } = openPayroll(`/payroll/${payday}`)
  state.owed = 100_000
  await user.click(await screen.findByRole('button', { name: 'Potong kasbon 1 pekerja' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Potong kasbon' }))
  await user.type(sheet.getByLabelText('29 · Sari'), '35000')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(server.sent(planPath)).toHaveLength(0)
  await user.click(sheet.getByRole('button', { name: 'Ya, tetap potong' }))
  expect(await screen.findByText('Potongan kasbon disimpan')).toBeVisible()
  expect(server.lastBody('plan_repayment')).toMatchObject({
    amount: 35_000,
    is_confirmed: true,
  })
})
