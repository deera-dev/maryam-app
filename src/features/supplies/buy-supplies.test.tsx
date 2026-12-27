import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const known = [
  { id: 'white', name: 'Benang putih', code: 'BNG', unit: 'roll', archived_at: null },
  { id: 'zip', name: 'Resleting', code: null, unit: 'dozen', archived_at: null },
  { id: 'old', name: 'Kancing lama', code: null, unit: 'pack', archived_at: 'x' },
]

function open() {
  const server = fakeMasters('supplies', known, { roles: ['admin'] })
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'POST /rest/v1/rpc/get_last_supply_purchase': () => [
      [{ supplier_id: 'cotton', payment: 'cash', cash_account_id: 'bank' }],
    ],
    'POST /rest/v1/rpc/buy_supplies': () => ['BL-2612-0002'],
    'POST /rest/v1/rpc/get_purchase': () => [[]],
  })
  return { server, user: openApp('/supplies/buy') }
}

it('buys several supplies on one note, starting from the last purchase', async () => {
  const { server, user } = open()
  await user.type(await screen.findByLabelText('Alat, baris 1'), 'kancing')
  expect(screen.queryByRole('option', { name: /Kancing/ })).not.toBeInTheDocument()
  await user.clear(screen.getByLabelText('Alat, baris 1'))
  await user.type(screen.getByLabelText('Alat, baris 1'), 'bng')
  await user.click(await screen.findByRole('option', { name: /Benang putih/ }))
  await waitFor(() => expect(screen.getByLabelText('Dibayar dari')).toHaveValue('bank'))
  expect(screen.getByLabelText('Supplier')).toHaveValue('cotton')
  expect(screen.getByLabelText('Jumlah, baris 1')).toHaveAccessibleDescription('roll')
  await user.type(screen.getByLabelText('Jumlah, baris 1'), '120')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi harganya.')).toBeVisible()
  expect(screen.getByText(/1 baris/)).toBeVisible()
  await user.type(screen.getByLabelText('Total harga, baris 1'), '1440000')
  await user.type(screen.getByLabelText('Alat, baris 2'), 'resl')
  await user.keyboard('{Enter}')
  await user.type(screen.getByLabelText('Jumlah, baris 2'), '2,5')
  await user.type(screen.getByLabelText('Total harga, baris 2'), '60000')
  expect(screen.getByText('2 alat')).toBeVisible()
  expect(screen.getByText('Rp 1.500.000')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('buy_supplies')).toMatchObject({
      supplier_id: 'cotton',
      lines: [
        { supply_id: 'white', quantity: 120, total_price: 1_440_000 },
        { supply_id: 'zip', quantity: 2.5, total_price: 60_000 },
      ],
      new_supplies: [],
      payment: 'cash',
      cash_account_id: 'bank',
      purchased_on: today(),
    }),
  )
  expect(user.history.location.pathname).toMatch(/^\/purchases\//)
})

it('takes a pasted note, and adds the supplies that are new', async () => {
  const { server, user } = open()
  await user.click(await screen.findByLabelText('Alat, baris 1'))
  await user.paste(
    [
      'Nama barang\tQty\tHarga satuan\tTotal',
      'resleting\t3\t20.000\tRp 60.000',
      'Kancing kayu\t2\t25.000\tRp 50.000',
      'Jarum\t1\t5.000\tRp 5.000',
      'benang PUTIH\t\t\t',
    ].join('\n'),
  )
  expect(screen.getByLabelText('Alat, baris 1')).toHaveValue('Resleting')
  expect(screen.getByLabelText('Total harga, baris 2')).toHaveValue('50.000')
  expect(screen.getByText(/1 baris belum diisi/)).toBeVisible()
  expect(screen.getAllByText(/tekan Daftarkan di bawah tabel/)).toHaveLength(2)
  expect(screen.getByRole('link', { name: 'Tambah supplier' })).toBeVisible()
  await user.click(await screen.findByRole('button', { name: 'Daftarkan semuanya' }))
  await user.selectOptions(screen.getByLabelText('Supplier'), 'Toko Kain')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Lengkapi dulu alat barunya.')).toBeVisible()

  const [firstType, secondType] = screen.getAllByLabelText('Jenis alat')
  const [firstUnit, secondUnit] = screen.getAllByLabelText('Satuan')
  if (!firstType || !firstUnit || !secondUnit) throw new Error('No new supplies')
  await user.selectOptions(firstType, 'Benang')
  expect(secondType).toHaveValue('thread')
  await user.selectOptions(firstUnit, 'Pcs')
  await user.selectOptions(secondUnit, 'Pak')
  expect(screen.getByLabelText('Jumlah, baris 2')).toHaveAccessibleDescription('pcs')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(server.lastBody('buy_supplies')).toBeDefined())
  const { lines, new_supplies } = server.lastBody('buy_supplies') as {
    lines: { supply_id: string }[]
    new_supplies: { id: string }[]
  }
  expect(new_supplies).toMatchObject([
    { name: 'Kancing kayu', supply_type_id: 'thread', unit: 'piece' },
    { name: 'Jarum', supply_type_id: 'thread', unit: 'pack' },
  ])
  expect(lines.map(({ supply_id }) => supply_id)).toEqual([
    'zip',
    new_supplies[0]?.id,
    new_supplies[1]?.id,
  ])
})
