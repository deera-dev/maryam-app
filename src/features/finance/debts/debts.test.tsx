import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openDebts } from '../../../../tests/fake-debts'
import { showCards } from '../../../../tests/show-cards'

beforeEach(showCards)

const save = () => screen.getByRole('button', { name: 'Simpan' })

it('lists what is owed, the most urgent first, with the totals', async () => {
  const { server, user } = openDebts('/finance/debts')
  const list = await screen.findByRole('list', { name: 'Tempo supplier' })
  const [old, far] = within(list).getAllByRole('listitem')
  expect(old).toHaveTextContent('Toko KainLewat tempoRp 300.000')
  expect(old).toHaveTextContent('dibayar Rp 200.000 dari Rp 500.000')
  expect(far).toHaveTextContent('Rp 700.000BL-2612-0002 · jatuh tempo 15 Jan 2099')
  expect(screen.getByText('Rp 1.000.000')).toBeVisible()
  expect(
    screen.getByText(
      'Rp 300.000 sudah lewat jatuh tempo · Rp 50.000 jatuh tempo minggu ini',
    ),
  ).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Jatuh tempo minggu ini' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Toko Kain' }))
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_payables')).toMatchObject({
      only_statuses: ['due_soon'],
      only_supplier_ids: ['cotton'],
    }),
  )
})

it('leads from what is due this week to those debts', async () => {
  const { server, user } = openDebts('/')
  server.state.waiting = [{ kind: 'due_payable', amount: 1 }]
  await user.click(
    await screen.findByRole('link', { name: '1 nota jatuh tempo minggu ini' }),
  )
  expect(await screen.findByRole('list', { name: 'Tempo supplier' })).toBeVisible()
  expect(server.lastBody('list_payables')).toMatchObject({ only_statuses: ['due_soon'] })
})

it('pays one debt from its row without typing the amount', async () => {
  const { server, user } = openDebts('/finance/debts')
  const [pay] = await screen.findAllByRole('link', { name: 'Bayar' })
  if (pay) await user.click(pay)
  expect(await screen.findByLabelText('Jumlah dibayar')).toHaveValue('Rp 300.000')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.click(save())
  expect(await screen.findByRole('list', { name: 'Tempo supplier' })).toBeVisible()
  expect(server.lastBody('record_payable_payment')).toMatchObject({
    supplier_id: 'cotton',
    cash_account_id: 'bank',
    items: [{ payable_id: 'old', amount: 300_000 }],
  })
})

it('splits a payment over several debts, and refuses too much', async () => {
  const { server, user } = openDebts('/finance/debts/pay')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih suppliernya.')).toBeVisible()
  await screen.findByRole('option', { name: 'Toko Kain' })
  await user.selectOptions(screen.getByLabelText('Supplier'), 'cotton')
  await waitFor(() =>
    expect(screen.getByLabelText('Jumlah dibayar')).toHaveValue('Rp 300.000'),
  )
  await user.click(screen.getByRole('checkbox', { name: /^BL-2612-0002/ }))
  const amount = screen.getByLabelText('Jumlah dibayar')
  expect(amount).toHaveValue('Rp 1.000.000')

  await user.clear(amount)
  await user.type(amount, '1100000')
  expect(screen.getByRole('alert')).toHaveTextContent('Paling banyak Rp 1.000.000.')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Laci toko')
  await user.click(save())
  expect(await screen.findByText(/Cek lagi jumlahnya/)).toBeVisible()

  await user.clear(amount)
  await user.type(amount, '400000')
  expect(
    screen.getByText('BL-2612-0001 lunas · BL-2612-0002 sisa Rp 600.000'),
  ).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_payable_payment')).toMatchObject({
      items: [
        { payable_id: 'old', amount: 300_000 },
        { payable_id: 'far', amount: 100_000 },
      ],
    }),
  )
})

it('shows a payment with its debts, and voids it', async () => {
  const { server, user } = openDebts('/finance/debts/payments/bt-1')
  expect(await screen.findByRole('heading', { name: 'BT-2612-0001' })).toBeVisible()
  const [first, second] = within(
    screen.getByRole('list', { name: 'Nota yang dibayar' }),
  ).getAllByRole('listitem')
  expect(first).toHaveTextContent('BL-2612-0001Rp 450.000Sudah lunas')
  expect(second).toHaveTextContent('Sisa Rp 100.000')
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah akun')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText(/Alasan: Salah akun/)).toBeVisible()
  expect(server.lastBody('void_payable_payment')).toEqual({
    payable_payment_id: 'bt-1',
    reason: 'Salah akun',
  })
  await user.click(screen.getByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText(/oleh Rina/)).toBeVisible()
})

it('says so when a payment does not exist', async () => {
  openDebts('/finance/debts/payments/gone')
  expect(await screen.findByRole('link', { name: 'Tempo supplier' })).toBeVisible()
})

it('keeps an admin away from the debts', async () => {
  openDebts('/finance/debts', 'admin')
  expect(await screen.findByText(/^Belum ada izin/)).toBeVisible()
})
