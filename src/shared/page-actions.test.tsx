import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openApp } from '../../tests/fake-supabase'
import { signInAs } from '../../tests/names-in'

it('keeps the third button of a page behind one more press on a phone', async () => {
  signInAs(['admin'])
  const user = openApp('/supplies')
  await user.click(await screen.findByRole('button', { name: 'Pilihan lain' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilihan lain' }))
  expect(sheet.getAllByRole('link').map((link) => link.textContent)).toEqual([
    'Tambah alat',
  ])
  await user.click(sheet.getByRole('link', { name: 'Tambah alat' }))
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Tambah alat' }),
  ).toBeVisible()
})
