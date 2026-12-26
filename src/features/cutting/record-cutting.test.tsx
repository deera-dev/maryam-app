import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { fakeFabric, openCutting } from '../../../tests/fake-cutting'

type User = ReturnType<typeof openCutting>['user']

async function pickFabric(user: User, name: string, label = 'Kain yang dipotong') {
  await user.click(await screen.findByRole('button', { name: label }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih bahan' }))
  await user.click(await sheet.findByRole('button', { name: new RegExp(name) }))
  return within(await screen.findByRole('group', { name }))
}

it('records a cut from the oldest lots, with its pieces per color and size', async () => {
  const { server, user } = openCutting()
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(
    await screen.findByText('Pilih kainnya, lalu isi jumlah tiap warna.'),
  ).toBeVisible()

  const wolfis = await pickFabric(user, 'Wolfis')
  expect(wolfis.queryByLabelText('3 · Merah')).not.toBeInTheDocument()
  expect(wolfis.getByLabelText('1 · Hitam')).toHaveAccessibleDescription('Sisa 18 yard')
  await user.type(wolfis.getByLabelText('1 · Hitam'), '14')
  await waitFor(() =>
    expect(wolfis.getByLabelText('1 · Hitam')).toHaveAccessibleDescription(
      'Diambil dari BL-1 10 yard, BL-2 4 yard',
    ),
  )
  const puring = await pickFabric(user, 'Puring', 'Tambah kain lain')
  await user.type(puring.getByLabelText('2 · Putih'), '3')

  await user.selectOptions(screen.getByLabelText('Tukang potong'), 'Wawan')
  const results = within(screen.getByRole('region', { name: 'Hasil potong' }))
  const black = within(results.getByRole('group', { name: '1 · Hitam' }))
  await user.type(black.getByLabelText('Midi'), '7')
  await user.type(black.getByLabelText('Jumbo'), '3')
  expect(results.getByText('10 pcs')).toBeVisible()
  expect(await screen.findByText('W-001-WOL')).toBeVisible()
  const spreads = screen.getByLabelText('Jumlah gelaran (boleh menyusul)')
  await user.type(spreads, '4')
  expect(spreads).toHaveAccessibleDescription(/^Tarif 4x gelaran belum ada/)
  await user.clear(spreads)
  await user.type(spreads, '2')
  expect(spreads).toHaveAccessibleDescription('Upah potong Rp 4.000 × 10 pcs = Rp 40.000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))

  await waitFor(() =>
    expect(server.lastBody('record_cutting')).toMatchObject({
      cutter_id: 'wawan',
      cut_on: today(),
      main_fabric_id: 'wolfis',
      short_code: 'WOL',
      spreads: 2,
      usages: [
        { colorway_id: 'wolfis-1', unit: 'yard', quantity: 14 },
        { colorway_id: 'puring-2', unit: 'yard', quantity: 3 },
      ],
      results: [
        { colorway_id: 'wolfis-1', size_id: 'midi', quantity: 7 },
        { colorway_id: 'wolfis-1', size_id: 'jumbo', quantity: 3 },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toMatch(/^\/products\//))
})

it('lets someone divide the lots by hand, and go back', async () => {
  const { server, user } = openCutting()
  const wolfis = await pickFabric(user, 'Wolfis')
  await user.type(wolfis.getByLabelText('1 · Hitam'), '14')
  await user.click(await wolfis.findByRole('button', { name: /Pilih lot sendiri/ }))
  const oldLot = await wolfis.findByLabelText('BL-1, masuk 1 Des 2026')
  expect(oldLot).toHaveValue('10')
  await user.clear(oldLot)
  await user.clear(wolfis.getByLabelText('BL-2, masuk 20 Des 2026'))
  await user.type(wolfis.getByLabelText('BL-2, masuk 20 Des 2026'), '9')
  await waitFor(() =>
    expect(wolfis.getByLabelText('BL-2, masuk 20 Des 2026')).toHaveAccessibleDescription(
      'Sisanya tinggal 8 yard. Kurangi jumlahnya.',
    ),
  )
  expect(server.lastBody('preview_cutting')).toMatchObject({
    usages: [{ colorway_id: 'wolfis-1', lots: [{ lot_id: 'new', quantity: 9 }] }],
  })
  await user.click(wolfis.getByRole('button', { name: /Pilihkan lot otomatis/ }))
  expect(wolfis.getByLabelText('1 · Hitam')).toHaveValue('14')
})

it('says how much is left when too much is typed', async () => {
  const { user } = openCutting()
  const wolfis = await pickFabric(user, 'Wolfis')
  await user.type(wolfis.getByLabelText('1 · Hitam'), '20')
  await waitFor(() =>
    expect(wolfis.getByLabelText('1 · Hitam')).toHaveAccessibleDescription(
      'Sisanya tinggal 18 yard. Kurangi jumlahnya.',
    ),
  )
})

it('takes another main fabric and short code, and drops pieces of the first', async () => {
  const { server, user } = openCutting()
  const wolfis = await pickFabric(user, 'Wolfis')
  await user.type(wolfis.getByLabelText('1 · Hitam'), '2')
  const puring = await pickFabric(user, 'Puring', 'Tambah kain lain')
  await user.type(puring.getByLabelText('2 · Putih'), '3')
  const results = within(await screen.findByRole('region', { name: 'Hasil potong' }))
  await user.type(await results.findByLabelText('Midi'), '9')

  await user.selectOptions(screen.getByLabelText('Bahan utama'), 'Puring')
  expect(await results.findByRole('group', { name: '2 · Putih' })).toBeVisible()
  await user.type(results.getByLabelText('Midi'), '1,5')
  await user.type(screen.getByLabelText('Singkatan (boleh kosong)'), 'vcs')
  expect(await screen.findByText('W-001-VCS')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Tukang potong'), 'Wawan')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(
    await screen.findByText('Isi jumlah pcs dengan angka, tanpa koma.'),
  ).toBeVisible()
  await user.clear(results.getByLabelText('Midi'))
  await user.type(results.getByLabelText('Midi'), '4')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_cutting')).toMatchObject({
      main_fabric_id: 'puring',
      short_code: 'VCS',
      results: [{ colorway_id: 'puring-2', size_id: 'midi', quantity: 4 }],
    }),
  )
})

it('counts panels whole, and lets a fabric go', async () => {
  const { user } = openCutting([fakeFabric('brukat', 'Brukat', 'panel')])
  const brukat = await pickFabric(user, 'Brukat')
  expect(brukat.queryByLabelText('Diukur dalam')).not.toBeInTheDocument()
  await user.type(brukat.getByLabelText('1 · Hitam'), '1,5')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlah panel tanpa koma.')).toBeVisible()
  await user.click(brukat.getByRole('button', { name: 'Keluarkan Brukat' }))
  expect(screen.queryByRole('group', { name: 'Brukat' })).not.toBeInTheDocument()
})
