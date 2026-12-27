import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { openFabrics } from '../../../tests/fake-fabrics'
import type { openApp } from '../../../tests/fake-supabase'

async function pickWolfis(user: ReturnType<typeof openApp>) {
  await user.type(await screen.findByLabelText('Bahan, baris 1'), 'wolf')
  await user.click(await screen.findByRole('option', { name: /MJF 256 Wolfis/ }))
}

const paste = async (user: ReturnType<typeof openApp>, label: string, text: string) => {
  await user.click(await screen.findByLabelText(label))
  await user.paste(text)
}

it('receives a fabric in several colors, paid from a cash account', async () => {
  const { server, user } = openFabrics('/fabrics/receive')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi dulu tabelnya.')).toBeVisible()

  await pickWolfis(user)
  await waitFor(() => expect(screen.getByLabelText('Jumlah, baris 1')).toHaveFocus())
  expect(screen.getByLabelText('Warna, baris 1')).toHaveValue('1 · Hitam')
  expect(screen.getByLabelText('Warna, baris 2')).toHaveValue('2 · Putih')
  expect(screen.getByLabelText('Warna, baris 3')).toHaveValue('')
  await user.keyboard('20{Enter}10,5')
  expect(screen.getByLabelText('Jumlah, baris 2')).toHaveValue('10,5')
  await user.type(screen.getByLabelText('Harga per yard, baris 1'), '20000')
  expect(screen.getByLabelText('Harga per yard, baris 1')).toHaveValue('20.000')
  await user.tab()
  expect(screen.getByLabelText('Harga per yard, baris 2')).toHaveValue('20.000')
  expect(await screen.findByText('Total 30,5 yard')).toBeVisible()
  expect(screen.getByText('Rp 610.000')).toBeVisible()
  expect(screen.getByLabelText('Supplier')).toHaveValue('cotton')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))

  await waitFor(() =>
    expect(server.lastBody('receive_fabrics')).toMatchObject({
      supplier_id: 'cotton',
      purchased_on: today(),
      payment: 'cash',
      cash_account_id: 'bank',
      new_fabrics: [],
      lines: [
        {
          fabric_id: 'wolfis',
          colorway_id: 'w1',
          quantity: 20,
          unit: 'yard',
          unit_price: 20_000,
        },
        { colorway_id: 'w2', quantity: 10.5, unit_price: 20_000 },
      ],
    }),
  )
  expect(user.history.location.pathname).toMatch(/^\/purchases\//)
})

it('starts from the last purchase, and asks for a due date on credit', async () => {
  const { server, user } = openFabrics('/fabrics/receive', 'panel', {
    supplier_id: 'cotton',
    payment: 'credit',
    cash_account_id: null,
    unit_price: 95_000,
  })
  await pickWolfis(user)
  await waitFor(() =>
    expect(screen.getByLabelText('Harga per panel, baris 2')).toHaveValue('95.000'),
  )
  expect(screen.queryByLabelText('Dibayar dari')).not.toBeInTheDocument()
  await user.type(screen.getByLabelText('Jumlah, baris 1'), '2,5')
  await user.type(screen.getByLabelText('Jatuh tempo'), today())
  expect(await screen.findByText('Isi jumlah panel tanpa koma.')).toBeVisible()
  expect(screen.getByText(/^1 baris belum diisi jumlahnya/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('1 baris perlu dibetulkan.')).toBeVisible()

  await user.clear(screen.getByLabelText('Jumlah, baris 1'))
  await user.type(screen.getByLabelText('Jumlah, baris 1'), '3')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('receive_fabrics')).toMatchObject({
      payment: 'credit',
      due_date: today(),
      lines: [{ colorway_id: 'w1', quantity: 3, unit: 'panel' }],
    }),
  )
  expect(server.lastBody('receive_fabrics')).not.toHaveProperty('cash_account_id')
})

it('takes a table from Excel, and registers what is new on the way', async () => {
  const { server, user } = openFabrics('/fabrics/receive')
  await paste(
    user,
    'Bahan, baris 1',
    [
      'Kain\tWarna\tQty\tHarga',
      'wolfis\thitam\t45.5\tRp 20.000',
      '\tMerah\t10\t20.000',
      'Voal Premium\t1 Moka\t30\tdua puluh',
    ].join('\r\n'),
  )
  expect(screen.getByLabelText('Bahan, baris 2')).toHaveValue('MJF 256 Wolfis')
  expect(screen.getByLabelText('Harga per yard, baris 3')).toHaveValue('dua puluh')
  expect(screen.getAllByText(/tekan Daftarkan di bawah tabel/)).toHaveLength(2)
  const missing = within(screen.getByRole('region', { name: 'Belum ada di daftar' }))
  expect(missing.getByText('Voal Premium')).toBeVisible()
  await user.click(
    missing.getByRole('button', { name: 'Daftarkan Warna Merah di MJF 256 Wolfis' }),
  )
  await user.click(missing.getByRole('button', { name: 'Daftarkan Voal Premium' }))
  expect(
    screen.queryByRole('region', { name: 'Belum ada di daftar' }),
  ).not.toBeInTheDocument()

  const added = within(screen.getByRole('group', { name: 'Bahan baru: Voal Premium' }))
  await waitFor(() => expect(added.getByLabelText('Singkatan')).toHaveValue('VLP'))
  await user.selectOptions(screen.getByLabelText('Supplier'), 'Toko Kain')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('1 baris perlu dibetulkan.')).toBeVisible()
  expect(screen.getByText('Lengkapi dulu bahan barunya.')).toBeVisible()
  await user.selectOptions(added.getByLabelText('Jenis bahan'), 'Polos')
  await user.clear(screen.getByLabelText('Harga per yard, baris 3'))
  await user.type(screen.getByLabelText('Harga per yard, baris 3'), '25000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))

  await waitFor(() => expect(server.lastBody('receive_fabrics')).toBeDefined())
  const { lines, new_fabrics } = server.lastBody('receive_fabrics') as {
    lines: Record<string, unknown>[]
    new_fabrics: Record<string, unknown>[]
  }
  expect(new_fabrics).toEqual([
    expect.objectContaining({
      name: 'Voal Premium',
      fabric_type_id: 'plain',
      short_code: 'VLP',
      unit: 'yard',
    }),
  ])
  expect(lines).toEqual([
    expect.objectContaining({ colorway_id: 'w1', quantity: 45.5 }),
    expect.objectContaining({ fabric_id: 'wolfis', color_code: '', color_name: 'Merah' }),
    expect.objectContaining({
      fabric_id: new_fabrics[0]?.id,
      color_code: '1',
      color_name: 'Moka',
      unit_price: 25_000,
    }),
  ])
})

it('takes rows from the paste sheet, and drops a row again', async () => {
  const { user } = openFabrics('/fabrics/receive')
  await user.click(await screen.findByRole('button', { name: 'Tempel dari Excel' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Tempel dari Excel' }))
  expect(sheet.getByRole('button', { name: 'Masukkan 0 baris' })).toBeDisabled()
  await user.click(sheet.getByLabelText('Baris dari Excel'))
  await user.paste('Wolfis\t1\t20\t20000\nWolfis\t1\t5\t21000')
  await user.click(sheet.getByRole('button', { name: 'Masukkan 2 baris' }))
  expect(await screen.findByText(/Samakan harganya/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus baris 2' }))
  expect(screen.queryByText(/Samakan harganya/)).not.toBeInTheDocument()
  expect(screen.getByLabelText('Bahan, baris 2')).toHaveValue('')
})

it('adds a new supplier on the way, and keeps what was typed', async () => {
  const { server, user } = openFabrics('/fabrics/receive')
  const suppliers = [{ id: 'cotton', name: 'Toko Kain', archived_at: null }]
  server.state.answers['GET /rest/v1/suppliers'] = () => [suppliers]
  server.state.answers['POST /rest/v1/rpc/save_supplier'] = () => {
    const { supplier_id } = server.lastBody('save_supplier') as { supplier_id: string }
    suppliers.push({ id: supplier_id, name: 'Toko Contoh', archived_at: null })
    return [null, 204]
  }
  await pickWolfis(user)
  await user.type(screen.getByLabelText('Jumlah, baris 1'), '20')
  await user.click(screen.getByRole('link', { name: 'Tambah supplier' }))
  await user.type(await screen.findByLabelText('Nama supplier'), 'Toko Contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))

  expect(await screen.findByLabelText('Jumlah, baris 1')).toHaveValue('20')
  expect(user.history.location.pathname).toBe('/fabrics/receive')
  await screen.findByRole('option', { name: 'Toko Contoh' })
  expect(screen.getByLabelText('Supplier')).toHaveDisplayValue('Toko Contoh')
})
