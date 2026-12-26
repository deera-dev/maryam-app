import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { listedCard, openHandIns, typeNumber } from '../../../../tests/fake-hand-ins'

it('says plainly why a card does not go on the list', async () => {
  const { user } = openHandIns()
  const says = async (typed: string, text: string) => {
    await typeNumber(user, typed)
    expect(await screen.findByText(text)).toBeVisible()
  }
  await says('9999', 'Kartu 9999 tidak ditemukan.')
  await says('0003', 'Kartu KJ-2612-0003 sudah dibatalkan.')
  await says('0005', 'Kartu KJ-2612-0005 sudah disetor dan selesai diperiksa.')
  expect(screen.getByRole('link', { name: 'Buka kartu' })).toHaveAttribute(
    'href',
    '/sewing-cards/card-0005',
  )
  await says('03', 'Semua kartu berakhiran 03 sudah selesai atau dibatalkan.')
  await typeNumber(user, '0101')
  expect(await screen.findByText(/Masuk daftar: W-002-WLF/)).toBeVisible()
  await says('0101', 'Kartu KJ-2612-0101 sudah ada di daftar.')
  await typeNumber(user, 'kartu')
  expect(screen.getByLabelText('Nomor kartu')).toHaveAccessibleDescription(
    'Tulis angka terakhirnya, misal 205, atau nomor lengkapnya.',
  )
})

it('lets the person choose when the digits fit more cards', async () => {
  const { user } = openHandIns()
  await typeNumber(user, '01')
  const found = within(await screen.findByRole('list', { name: 'Yang mana?' }))
  await user.click(found.getByRole('button', { name: /W-002-WLF/ }))
  expect(await listedCard('0101')).toBeDefined()
  expect(screen.queryByRole('list', { name: 'Yang mana?' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Keluarkan KJ-2612-0101' }))
  expect(screen.queryByRole('button', { name: 'Simpan' })).toBeNull()
})
