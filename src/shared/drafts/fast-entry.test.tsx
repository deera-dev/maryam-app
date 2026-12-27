import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openPayroll } from '../../../tests/fake-payroll'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('walks through a form with Enter and saves with Ctrl and Enter', async () => {
  const { server, user } = openPayroll('/pay-adjustments/new?worker=sari')
  await screen.findByRole('option', { name: 'Lembur' })
  await user.selectOptions(screen.getByLabelText('Jenis tambahan'), 'Lembur')
  await user.type(screen.getByLabelText('Jumlah'), '2500{Enter}')
  expect(screen.getByLabelText('Alasan')).toHaveFocus()
  await user.keyboard('Lembur{Enter}')
  expect(screen.getByLabelText('Tanggal')).toHaveFocus()
  expect(server.sent('/rest/v1/rpc/record_pay_adjustment')).toHaveLength(0)

  await user.keyboard('{Control>}{Enter}{/Control}')
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(server.lastBody('record_pay_adjustment')).toMatchObject({
    amount: 2500,
    reason: 'Lembur',
  })
})

it('offers an empty form for the next record', async () => {
  const { server, user } = openPayroll('/cash-advances/new?worker=sari')
  server.state.answers['POST /rest/v1/rpc/record_cash_advance'] = () => {
    server.drafts.kept.length = 0
    return [null, 204]
  }
  await user.type(await screen.findByLabelText('Jumlah'), '50000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await screen.findByRole('list', { name: 'Kasbon' })

  await user.click(await screen.findByRole('button', { name: 'Catat lagi' }))
  expect(await screen.findByLabelText('Jumlah')).toHaveValue('')
  expect(screen.getByLabelText('Pekerja')).toHaveTextContent('Pilih pekerja')
})

it('goes back to the page that asked for the record', async () => {
  const { user } = openPayroll('/payroll')
  await user.click(await screen.findByRole('link', { name: /29 · Sari/ }))
  await user.click(await screen.findByRole('link', { name: 'Catat kasbon' }))
  await user.type(await screen.findByLabelText('Jumlah'), '50000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))

  expect(await screen.findByText('Upah jahit')).toBeVisible()
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Catat lagi' })).not.toBeInTheDocument(),
  )
})
