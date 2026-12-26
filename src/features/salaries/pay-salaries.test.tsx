import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { openSalaries, salaryMonth } from '../../../tests/fake-salaries'
import { formatMonth } from './salary-month'

it('pays one salary with a changed repayment', async () => {
  const { server, user } = openSalaries('/salaries')
  await user.click(await screen.findByRole('button', { name: 'Bayar gaji' }))
  const sheet = within(
    await screen.findByRole('dialog', { name: `Gaji ${formatMonth(salaryMonth)}` }),
  )
  const repayment = await sheet.findByLabelText('Potong kasbon Rina Contoh')
  expect(repayment).toHaveValue('Rp 50.000')
  await user.clear(repayment)
  await user.type(repayment, '250000')
  await user.click(sheet.getByRole('button', { name: 'Bayar gaji' }))
  expect(sheet.getByText('Paling banyak Rp 200.000.')).toBeVisible()
  expect(sheet.getByText('Pilih akun kasnya.')).toBeVisible()
  expect(server.sent('/rest/v1/rpc/pay_salaries')).toHaveLength(0)

  await user.clear(repayment)
  await user.type(repayment, '200000')
  await user.selectOptions(sheet.getByLabelText('Dibayar dari'), 'Kas contoh')
  expect(sheet.getByRole('status')).toHaveTextContent('Total Rp 3.350.000')
  await user.click(sheet.getByRole('button', { name: 'Bayar gaji' }))
  expect(await screen.findByText('Gaji dicatat sudah dibayar')).toBeVisible()
  expect(server.lastBody('pay_salaries')).toEqual({
    brand_id: expect.any(String),
    month: salaryMonth,
    payments: [{ staff_id: 'rina', repayment: 200_000 }],
    cash_account_id: 'cash',
    paid_on: today(),
    expected_total: 3_350_000,
  })
  expect(await screen.findByRole('link', { name: 'Cetak semua slip' })).toBeVisible()
})

it('pays several at once and leaves closed accounts unticked', async () => {
  const { server, state, user } = openSalaries('/')
  Object.assign(state, { budi: 'unpaid', isBudiClosed: true })
  user.history.push('/salaries')
  await user.click(await screen.findByRole('button', { name: 'Bayar gaji 2 staf' }))
  const sheet = within(await screen.findByRole('dialog'))
  const budi = sheet.getByRole('checkbox', { name: /Budi Contoh/ })
  const rina = sheet.getByRole('checkbox', { name: /Rina Contoh/ })
  expect(budi).not.toBeChecked()
  expect(rina).toBeChecked()
  await user.click(rina)
  expect(sheet.getByRole('status')).toHaveTextContent('Centang dulu yang mau dibayar.')
  await user.click(rina)
  await user.click(budi)
  await user.selectOptions(await sheet.findByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.click(sheet.getByRole('button', { name: 'Bayar gaji' }))
  expect(await screen.findByText('Gaji dicatat sudah dibayar')).toBeVisible()
  expect(server.lastBody('pay_salaries')).toMatchObject({
    payments: [
      { staff_id: 'budi', repayment: 0 },
      { staff_id: 'rina', repayment: 50_000 },
    ],
    expected_total: 4_480_000,
  })
})

it('says why a payment was refused', async () => {
  const { server, user } = openSalaries('/salaries')
  server.state.answers['POST /rest/v1/rpc/pay_salaries'] = () => [
    { code: 'SL003', message: 'refused' },
    400,
  ]
  await user.click(await screen.findByRole('button', { name: 'Bayar gaji' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.selectOptions(await sheet.findByLabelText('Dibayar dari'), 'Kas contoh')
  await user.click(sheet.getByRole('button', { name: 'Bayar gaji' }))
  expect(await sheet.findByRole('alert')).toBeVisible()
  expect(screen.queryByText('Gaji dicatat sudah dibayar')).toBeNull()
})
