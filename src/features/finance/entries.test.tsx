import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFinance } from '../../../tests/fake-finance'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const save = () => screen.getByRole('button', { name: 'Simpan' })

it('records an expense, and remembers the account for the next one', async () => {
  const { server, user } = openFinance('/finance/entries/new')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlahnya.')).toBeVisible()
  expect(screen.getByText('Pilih kategorinya.')).toBeVisible()
  expect(screen.getByText('Pilih akunnya.')).toBeVisible()

  await user.type(screen.getByLabelText('Jumlah'), '750000')
  const purpose = screen.getByLabelText('Untuk apa')
  expect(
    within(purpose).queryByRole('option', { name: 'Upah borongan' }),
  ).not.toBeInTheDocument()
  await user.selectOptions(purpose, 'Listrik dan air')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.type(screen.getByLabelText(/^Catatan/), 'Token')
  await user.click(save())
  expect(await screen.findByRole('list', { name: 'Uang masuk keluar' })).toBeVisible()
  expect(server.lastBody('record_cash_entry')).toMatchObject({
    kind: 'money_out',
    amount: 750_000,
    cash_category_id: 'power',
    cash_account_id: 'bank',
    note: 'Token',
  })

  await user.click(await screen.findByRole('button', { name: 'Catat lagi' }))
  expect(await screen.findByLabelText('Dibayar dari')).toHaveValue('bank')
})

it('asks where the money came from when it comes in', async () => {
  const { server, user } = openFinance('/finance/entries/new')
  await screen.findByRole('option', { name: 'Listrik dan air' })
  await user.selectOptions(screen.getByLabelText('Untuk apa'), 'Listrik dan air')
  await user.click(screen.getByLabelText('Uang masuk'))
  const source = screen.getByLabelText('Dari mana')
  expect(source).toHaveValue('')
  await user.selectOptions(source, 'Tambahan modal dari owner')
  await user.type(screen.getByLabelText('Jumlah'), '5000')
  await user.selectOptions(screen.getByLabelText('Masuk ke'), 'Laci toko')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cash_entry')).toMatchObject({
      kind: 'money_in',
      cash_category_id: 'capital',
      cash_account_id: 'drawer',
    }),
  )
})

it('moves money and shows both balances before saving', async () => {
  const { server, user } = openFinance('/finance/transfers')
  const list = await screen.findByRole('list', { name: 'Pindah dana' })
  expect(list).toHaveTextContent('Rekening contoh ke Laci toko')
  expect(list).toHaveTextContent('Rp 100.000 · biaya admin Rp 6.500')

  await user.click(screen.getByRole('link', { name: 'Pindahkan dana' }))
  await user.selectOptions(await screen.findByLabelText('Dari akun'), 'Rekening contoh')
  await user.selectOptions(screen.getByLabelText('Ke akun'), 'Rekening contoh')
  await user.type(screen.getByLabelText('Jumlah'), '200000')
  await user.click(save())
  expect(await screen.findByText('Pilih dua akun yang berbeda.')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Ke akun'), 'Laci toko')
  await user.type(screen.getByLabelText(/^Biaya admin/), '2500')
  expect(
    await screen.findByText(
      'Rekening contoh jadi Rp 497.500 · Laci toko jadi Rp 250.000',
    ),
  ).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cash_transfer')).toMatchObject({
      from_account_id: 'bank',
      to_account_id: 'drawer',
      amount: 200_000,
      fee: 2500,
    }),
  )
})

it('opens the accounts that have no opening balance yet, in one sheet', async () => {
  const { server, user } = openFinance('/finance/opening')
  expect(await screen.findByLabelText('Rekening contoh')).toBeVisible()
  expect(screen.queryByLabelText('Laci toko')).not.toBeInTheDocument()
  expect(screen.getByText('Sudah diisi: Laci toko.')).toBeVisible()
  await user.click(save())
  expect(await screen.findByText('Isi minimal satu akun.')).toBeVisible()
  await user.type(screen.getByLabelText('Rekening contoh'), '1000000')
  expect(screen.getByText('Rp 1.000.000')).toBeVisible()
  await user.click(save())
  expect(await screen.findByRole('list', { name: 'Uang masuk keluar' })).toBeVisible()
  expect(server.lastBody('record_opening_balances')).toMatchObject({
    balances: [{ cash_account_id: 'bank', amount: 1_000_000 }],
  })
  expect(screen.queryByRole('link', { name: 'Isi saldo awal' })).not.toBeInTheDocument()
})

it('has nothing to open when every account is opened', async () => {
  const { state } = openFinance('/finance/opening')
  state.isOpened = true
  expect(await screen.findByText('Semua akun sudah punya saldo awal.')).toBeVisible()
})

it('shows one entry, and voids it with a reason', async () => {
  const { server, user } = openFinance('/finance/entries/transfer')
  expect(await screen.findByRole('heading', { name: 'KU-2612-0002' })).toBeVisible()
  expect(screen.getByText('Uang receh')).toBeVisible()
  expect(screen.getByText(/^Rp 6.500, Ikut keluar/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah akun')
  expect(sheet.getByText(/saldo akunnya dihitung ulang/)).toBeVisible()
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText(/Alasan: Salah akun/)).toBeVisible()
  expect(server.lastBody('void_cash_entry')).toEqual({
    cash_entry_id: 'transfer',
    reason: 'Salah akun',
  })
  await user.click(screen.getByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText(/oleh Rina/)).toBeVisible()
})

it('chooses the category that was added on the way', async () => {
  const { server, user } = openFinance('/finance/entries/new')
  const categories = server.state.answers['GET /rest/v1/cash_categories']
  const known = [
    { id: 'power', name: 'Listrik dan air', kind: 'money_out', archived_at: null },
  ]
  server.state.answers['GET /rest/v1/cash_categories'] = (sent, query) =>
    query.has('id') && categories ? categories(sent, query) : [known]
  server.state.answers['POST /rest/v1/rpc/save_cash_category'] = () => {
    const { cash_category_id } = server.lastBody('save_cash_category') as {
      cash_category_id: string
    }
    known.push({
      id: cash_category_id,
      name: 'Parkir',
      kind: 'money_out',
      archived_at: null,
    })
    return [null, 204]
  }
  await user.type(await screen.findByLabelText('Jumlah'), '5000')
  await user.click(screen.getByRole('link', { name: 'Tambah kategori' }))
  await user.type(await screen.findByLabelText('Nama kategori'), 'Parkir')
  await user.click(save())
  await screen.findByRole('option', { name: 'Parkir' })
  expect(screen.getByLabelText('Untuk apa')).toHaveDisplayValue('Parkir')
  expect(screen.getByLabelText('Jumlah')).toHaveDisplayValue('Rp 5.000')
})
