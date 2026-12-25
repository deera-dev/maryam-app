import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openPayroll } from '../../../tests/fake-payroll'

it('records a deduction with its reason', async () => {
  const { server, user } = openPayroll('/pay-adjustments/new?worker=sari')
  await user.click(await screen.findByLabelText('Potongan'))
  await user.type(screen.getByLabelText('Jumlah'), '15000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Tulis alasannya/)).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Ganti barang')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('list', { name: 'Tambahan dan potongan' })).toBeVisible()
  expect(server.lastBody('record_pay_adjustment')).toMatchObject({
    worker_id: 'sari',
    direction: 'deduction',
    amount: 15_000,
    reason: 'Ganti barang',
  })
})

it('voids an adjustment that still waits', async () => {
  const { user } = openPayroll('/pay-adjustments')
  const list = await screen.findByRole('list', { name: 'Tambahan dan potongan' })
  expect(list).toHaveTextContent('Bonus rapi')
  expect(list).toHaveTextContent('+ Rp 3.000')
  await user.click(within(list).getByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah orang')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Alasan: Salah orang')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull()
})
