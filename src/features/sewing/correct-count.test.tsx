import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openSewing } from '../../../tests/fake-sewing'

it('counts the pieces of a card again, with a reason', async () => {
  const { server, user } = openSewing('/sewing-cards/first')
  await user.click(await screen.findByRole('button', { name: 'Betulkan jumlah' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Betulkan jumlah' }))
  expect(sheet.getByLabelText('Alasan')).toHaveValue('Salah hitung')
  await user.clear(sheet.getByLabelText('1 · Hitam'))
  await user.type(sheet.getByLabelText('1 · Hitam'), '0')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(sheet.getByText('Isi jumlah tiap warna, paling sedikit 1.')).toBeVisible()
  await user.clear(sheet.getByLabelText('1 · Hitam'))
  await user.type(sheet.getByLabelText('1 · Hitam'), '6')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Jumlah dibetulkan')).toBeVisible()
  expect(server.lastBody('correct_sewing_card')).toMatchObject({
    sewing_card_id: 'first',
    colors: [{ quantity: 6 }, { quantity: 5 }],
    reason: 'Salah hitung',
  })
})
