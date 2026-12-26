import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFinance } from '../../../tests/fake-finance'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const listed = (name = 'Uang masuk keluar') => screen.findByRole('list', { name })

it('shows what every account holds, and each row with the way to its note', async () => {
  openFinance('/finance')
  const accounts = await listed('Sisa uang per akun')
  expect(accounts).toHaveTextContent('Laci tokoRp 50.000')
  expect(screen.getByText('Rp 750.000')).toBeVisible()

  const [bought, moved, unknown] = within(await listed()).getAllByRole('listitem')
  if (!bought || !moved || !unknown) throw new Error('Three rows were expected')
  expect(bought).toHaveTextContent('Belanja bahan- Rp 300.000Toko Kain')
  expect(bought).toHaveTextContent('Saldo Rekening contoh Rp 700.000')
  expect(within(bought).getByRole('link')).toHaveAttribute('href', '/purchases/purchase')
  expect(moved).toHaveTextContent('ke Laci toko')
  expect(moved).toHaveTextContent('Dibatalkan')
  expect(within(moved).getByRole('link')).toHaveAttribute(
    'href',
    '/finance/entries/transfer',
  )
  expect(unknown).toHaveTextContent('+ Rp 100.000')
  expect(unknown).toHaveTextContent('Pembatalan')
  expect(within(unknown).queryByRole('link')).not.toBeInTheDocument()
})

it('narrows the rows in the database', async () => {
  const { server, user } = openFinance('/finance')
  await listed()
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(await sheet.findByRole('checkbox', { name: 'Rekening contoh' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Uang keluar' }))
  await user.click(await sheet.findByRole('checkbox', { name: 'Listrik dan air' }))
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_cash_movements')).toMatchObject({
      only_account_ids: ['bank'],
      only_kinds: ['money_out'],
      only_category_ids: ['power'],
    }),
  )
})

it('opens the book of one account', async () => {
  const { server, user } = openFinance('/finance')
  await user.click(
    within(await listed('Sisa uang per akun')).getByRole('link', {
      name: /Rekening contoh/,
    }),
  )
  expect(await screen.findByRole('heading', { name: 'Rekening contoh' })).toBeVisible()
  expect(await listed('Buku akun ini')).toBeVisible()
  expect(server.lastBody('list_cash_movements')).toMatchObject({
    only_account_ids: ['bank'],
  })
  expect(screen.getByRole('link', { name: 'Isi saldo awal' })).toBeVisible()
})

it('says so when an account does not exist', async () => {
  openFinance('/finance/accounts/gone')
  expect(await screen.findByRole('link', { name: 'Uang masuk keluar' })).toBeVisible()
  expect(screen.queryByRole('list', { name: 'Buku akun ini' })).not.toBeInTheDocument()
})

it('keeps an admin away from the money', async () => {
  openFinance('/finance', 'admin')
  expect(await screen.findByText(/^Belum ada izin/)).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Keuangan' })).not.toBeInTheDocument()
})

it('adds up a day, and leads each category to its rows', async () => {
  const { server, user } = openFinance('/finance/balances?day=2026-12-24')
  expect(await listed('Per akun')).toHaveTextContent(
    'Rekening contohRp 700.000Awal Rp 1.000.000 · Keluar Rp 300.000',
  )
  expect(screen.getByText('Total semua akun, 24 Des 2026')).toBeVisible()
  expect(server.lastBody('get_cash_balances')).toMatchObject({
    from_day: '2026-12-24',
    until_day: '2026-12-24',
  })
  await user.click(await screen.findByRole('link', { name: 'Hari sebelumnya' }))
  expect(await screen.findByText('23 Des 2026')).toBeVisible()
  await user.click(await screen.findByRole('link', { name: 'Hari berikutnya' }))
  await user.click(await screen.findByRole('link', { name: /^Listrik dan air/ }))
  await waitFor(() =>
    expect(server.lastBody('list_cash_movements')).toMatchObject({
      search: 'Listrik dan air',
      occurred_from: '2026-12-24',
      occurred_until: '2026-12-24',
    }),
  )
})

it('adds up a month with its days', async () => {
  const { server, user } = openFinance('/finance/balances?month=2026-11')
  expect(await screen.findByText('November 2026')).toBeVisible()
  expect(server.lastBody('get_cash_balances')).toMatchObject({
    from_day: '2026-11-01',
    until_day: '2026-11-30',
  })
  const days = await listed('Per hari')
  expect(days).toHaveTextContent('24 Des 2026Rp 750.000saldo akhir')
  expect(days).toHaveTextContent('Masuk Rp 20.000 · Keluar Rp 300.000')
  await user.click(within(days).getByRole('link'))
  expect(await screen.findByText('Total semua akun, 24 Des 2026')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Bulanan' }))
  expect(await screen.findByText('Desember 2026')).toBeVisible()
})
