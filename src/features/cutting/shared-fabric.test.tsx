import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCorrection, openCutting } from '../../../tests/fake-cutting'

type User = ReturnType<typeof openCutting>['user']

async function pickFabric(user: User, name: string, label = 'Kain yang dipotong') {
  await user.click(await screen.findByRole('button', { name: label }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih bahan' }))
  await user.click(await sheet.findByRole('button', { name: new RegExp(name) }))
  return within(await screen.findByRole('group', { name }))
}
const save = () => screen.getByRole('button', { name: 'Simpan' })

it('counts lining for every garment from what the cutting book says', async () => {
  const { server, user } = openCutting()
  const wolfis = await pickFabric(user, 'Wolfis')
  await user.type(wolfis.getByLabelText('1 · Hitam'), '14')
  const puring = await pickFabric(user, 'Puring', 'Tambah kain lain')
  await user.selectOptions(puring.getByLabelText('Diukur dalam'), 'Cm')
  await user.type(puring.getByLabelText('Untuk berapa baju'), '4')
  await user.type(puring.getByLabelText('2 · Putih'), '350')
  expect(
    puring.getByText('Isi dulu hasil potongnya, nanti totalnya kehitung.'),
  ).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Tukang potong'), 'Wawan')
  await user.click(save())
  expect(await screen.findByText('Isi hasil potongnya.')).toBeVisible()

  const results = within(screen.getByRole('region', { name: 'Hasil potong' }))
  await user.type(results.getByLabelText('Midi'), '10')
  expect(puring.getByText('350 cm ÷ 4 × 10 baju = 875 cm = 9,57 yard')).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cutting')).toMatchObject({
      main_fabric_id: 'wolfis',
      usages: [
        { colorway_id: 'wolfis-1', unit: 'yard', quantity: 14 },
        { colorway_id: 'puring-2', unit: 'centimeter', quantity: 875 },
      ],
    }),
  )
})

it('shares each main color among its own pieces, and asks for the rest', async () => {
  const { server, user } = openCutting()
  const wolfis = await pickFabric(user, 'Wolfis')
  await user.type(wolfis.getByLabelText('Untuk berapa baju'), '2')
  await user.type(wolfis.getByLabelText('1 · Hitam'), '3')
  await user.type(wolfis.getByLabelText('2 · Putih'), '2,5')
  const results = within(await screen.findByRole('region', { name: 'Hasil potong' }))
  const black = within(await results.findByRole('group', { name: '1 · Hitam' }))
  const white = within(results.getByRole('group', { name: '2 · Putih' }))
  await user.type(black.getByLabelText('Midi'), '6')
  await user.type(white.getByLabelText('Midi'), '4')
  expect(wolfis.getByText('3 yard ÷ 2 × 6 baju = 9 yard')).toBeVisible()
  expect(wolfis.getByText('2,5 yard ÷ 2 × 4 baju = 5 yard')).toBeVisible()

  const puring = await pickFabric(user, 'Puring', 'Tambah kain lain')
  await user.type(puring.getByLabelText('Untuk berapa baju'), '4')
  await user.type(puring.getByLabelText('1 · Hitam'), '2')
  await user.type(puring.getByLabelText('2 · Putih'), '2')
  await user.selectOptions(screen.getByLabelText('Tukang potong'), 'Wawan')
  await user.click(save())
  expect(
    await screen.findByText(
      'Isi dulu hasil potongnya, atau dipakai di berapa baju untuk tiap warna.',
    ),
  ).toBeVisible()
  await user.type(puring.getByLabelText('Dipakai di berapa baju, 1 · Hitam'), '6')
  await user.type(puring.getByLabelText('Dipakai di berapa baju, 2 · Putih'), '4')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cutting')).toMatchObject({
      usages: [
        { colorway_id: 'wolfis-1', quantity: 9 },
        { colorway_id: 'wolfis-2', quantity: 5 },
        { colorway_id: 'puring-1', quantity: 3 },
        { colorway_id: 'puring-2', quantity: 2 },
      ],
    }),
  )
})

it('corrects a cut the same way, without the lots that were picked', async () => {
  const { server, user } = openCorrection()
  const wolfis = within(await screen.findByRole('group', { name: 'Wolfis' }))
  await wolfis.findByLabelText('BL-1, masuk 1 Des 2026')
  await user.type(wolfis.getByLabelText('Untuk berapa baju'), '7')
  expect(wolfis.getByText(/^14,5 yard ÷ 7 × 7 baju = 14,5 yard$/)).toBeVisible()
  expect(wolfis.getByText(/^2 yard ÷ 7 × 2 baju = 0,57 yard$/)).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('correct_cutting')).toMatchObject({
      usages: [
        { colorway_id: 'wolfis-1', quantity: 14.5 },
        { colorway_id: 'wolfis-3', quantity: 0.571429 },
      ],
    }),
  )
})
