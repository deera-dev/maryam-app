import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openDebts } from '../../../../tests/fake-debts'
import { showCards } from '../../../../tests/show-cards'

beforeEach(showCards)

const save = () => screen.getByRole('button', { name: 'Simpan' })

it('takes the old debts from Excel, registering a new supplier', async () => {
  const { server, user } = openDebts('/finance/debts')
  await user.click(await screen.findByRole('link', { name: 'Catat utang lama' }))
  await user.click(await screen.findByLabelText('Supplier, baris 1'))
  await user.paste(
    [
      'Supplier\tNo nota\tTgl\tJatuh tempo\tSisa',
      'toko kain\tNK-12\t2/11/2026\t2/1/2027\tRp 1.500.000',
      '\tNK-13\t10 Nov 2026\t10/1/2027\t250.000',
      'Toko Baru\t\t1/12/2026\t31/12/2026\t100000',
    ].join('\n'),
  )
  expect(screen.getByLabelText('Supplier, baris 2')).toHaveValue('Toko Kain')
  await user.click(await screen.findByRole('button', { name: 'Daftarkan Toko Baru' }))
  expect(
    within(screen.getByRole('region', { name: 'Supplier baru' })).getByText('Toko Baru'),
  ).toBeVisible()
  expect(screen.getByText('3 nota')).toBeVisible()
  expect(screen.getByText('Rp 1.850.000')).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_opening_payables')).toMatchObject({
      new_suppliers: [{ name: 'Toko Baru' }],
      lines: [
        {
          supplier_id: 'cotton',
          document_number: 'NK-12',
          incurred_on: '2026-11-02',
          due_date: '2027-01-02',
          amount: 1_500_000,
        },
        { supplier_id: 'cotton', document_number: 'NK-13', incurred_on: '2026-11-10' },
        { document_number: '', due_date: '2026-12-31', amount: 100_000 },
      ],
    }),
  )
  expect(user.history.location.pathname).toBe('/finance/debts')
})

it('marks the rows that cannot be right', async () => {
  const { server, user } = openDebts('/finance/debts/opening')
  await user.click(await screen.findByLabelText('Supplier, baris 1'))
  await user.paste(
    [
      'Supplier\tNomor nota\tTanggal nota\tJatuh tempo\tSisa utang',
      'toko kain\tA1\t1/11/2026\t1/10/2026\t1000',
      'toko kain\ta1\t1/11/2026\t1/12/2026\t1000',
      'toko kain\tA2\t1/11/2099\tminggu depan\t',
    ].join('\n'),
  )
  await user.click(save())
  expect(await screen.findByText('3 baris perlu dibetulkan.')).toBeVisible()
  for (const text of [
    'Jatuh temponya tidak boleh sebelum tanggal nota.',
    'Nomor nota ini sudah ada di atas untuk supplier yang sama.',
    'Pilih tanggal notanya, paling lambat hari ini.',
    'Tulis tanggalnya seperti 31/12/2026, tanggal dulu baru bulan.',
    'Isi sisa utangnya.',
  ]) {
    expect(screen.getByText(text)).toBeVisible()
  }
  expect(server.lastBody('record_opening_payables')).toBeUndefined()
})

it('opens an old debt from the list, and voids it', async () => {
  const { server, user } = openDebts('/finance/debts')
  await user.click(await screen.findByRole('link', { name: /BL-2612-0002/ }))
  expect(await screen.findByText(/^Utang dari sebelum aplikasi/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Bayar tempo' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batalkan utang lama' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan utang lama' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Sudah lunas')
  await user.click(sheet.getByRole('button', { name: 'Batalkan utang lama' }))
  await waitFor(() =>
    expect(screen.queryByRole('link', { name: 'Bayar tempo' })).not.toBeInTheDocument(),
  )
  expect(server.lastBody('void_opening_payable')).toMatchObject({
    payable_id: 'far',
    reason: 'Sudah lunas',
  })
})

it('corrects an old debt that was typed wrong', async () => {
  const { server, user } = openDebts('/finance/debts/far')
  await user.click(await screen.findByRole('button', { name: 'Betulkan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Betulkan utang lama' }))
  expect(sheet.getByText(/^Untuk angka atau tanggal yang salah ketik/)).toBeVisible()
  await user.clear(sheet.getByLabelText('Sisa waktu dicatat'))
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await sheet.findByText('Isi sisa utangnya.')).toBeVisible()
  expect(sheet.getByText('Isi alasannya dulu.')).toBeVisible()
  await user.type(sheet.getByLabelText('Sisa waktu dicatat'), '750000')
  await user.type(sheet.getByLabelText('Alasan'), 'Salah ketik')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_opening_payable')).toMatchObject({
      payable_id: 'far',
      amount: 750_000,
      reason: 'Salah ketik',
    }),
  )
})

it('says so when the debt does not exist, or is not theirs to see', async () => {
  openDebts('/finance/debts/nothing')
  expect(await screen.findByRole('link', { name: 'Tempo supplier' })).toBeVisible()
})
