import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openPayroll } from '../../../tests/fake-payroll'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('records a deduction with its reason', async () => {
  const { server, user } = openPayroll('/pay-adjustments/new?worker=sari')
  await screen.findByRole('option', { name: 'Lembur' })
  await user.selectOptions(screen.getByLabelText('Jenis tambahan'), 'Lembur')
  await user.click(screen.getByLabelText('Potongan'))
  expect(screen.getByLabelText('Jenis potongan')).toHaveValue('')
  await user.type(screen.getByLabelText('Jumlah'), '15000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Tulis alasannya/)).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Ganti barang')
  await user.selectOptions(screen.getByLabelText('Jenis potongan'), 'Denda')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('list', { name: 'Bonus dan denda' })).toBeVisible()
  expect(server.lastBody('record_pay_adjustment')).toMatchObject({
    worker_id: 'sari',
    direction: 'deduction',
    kind_id: 'fine',
    amount: 15_000,
    reason: 'Ganti barang',
  })
})

it('voids an adjustment that still waits', async () => {
  const { user } = openPayroll('/pay-adjustments')
  const list = await screen.findByRole('list', { name: 'Bonus dan denda' })
  expect(list).toHaveTextContent('Lembur · Bonus rapi')
  expect(list).toHaveTextContent('+ Rp 3.000')
  await user.click(within(list).getByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah orang')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Alasan: Salah orang')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull()
})

it('narrows adjustments by day and sorts them by amount', async () => {
  const { server, user } = openPayroll('/pay-adjustments')
  await screen.findByRole('list', { name: 'Bonus dan denda' })
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Potongan' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Denda' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Rina' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-25')
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await user.click(await screen.findByRole('button', { name: 'Urutkan: Terbaru' }))
  await user.click(await screen.findByRole('button', { name: 'Jumlah terbesar' }))
  await waitFor(() =>
    expect(server.lastBody('list_pay_adjustments')).toMatchObject({
      only_directions: ['deduction'],
      only_kind_ids: ['fine'],
      only_person_ids: [],
      only_recorder_ids: ['rina'],
      occurred_from: '2026-12-01',
      occurred_until: '2026-12-25',
      sort: 'amount',
    }),
  )
})
