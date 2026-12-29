import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

const current = 'gamis-lama-2025'
const next = 'gamis-biru-2026'
const path = '/functions/v1/change-password'

async function openSheet(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Ganti kata sandi' }))
  return within(await screen.findByRole('dialog', { name: 'Ganti kata sandi' }))
}

async function fill(user: UserEvent, sheet: ReturnType<typeof within>) {
  await user.type(sheet.getByLabelText('Kata sandi sekarang'), current)
  await user.type(sheet.getByLabelText('Kata sandi baru'), next)
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
}

it('changes the password after checking the current one', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  const user = openApp('/account')
  const sheet = await openSheet(user)
  expect(sheet.getByText(/^Perangkat lain .* keluar paling lama 1 jam/)).toBeVisible()
  await fill(user, sheet)

  expect(await screen.findByText('Kata sandi diganti')).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(server.sent(path).at(-1)?.body).toEqual({
    current_password: current,
    password: next,
  })
  expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(next)
})

it('changes nothing when the current password is wrong', async () => {
  const server = fakeSupabase({
    changePassword: { status: 401, error: 'invalid_credentials' },
  })
  server.keepSignedIn()
  const user = openApp('/account')
  const sheet = await openSheet(user)
  await fill(user, sheet)

  expect(await sheet.findByText('Kata sandi sekarang salah.')).toBeVisible()
  expect(sheet.getByLabelText('Kata sandi sekarang')).toHaveFocus()
  expect(sheet.queryByRole('alert')).not.toBeInTheDocument()
})

it('asks for another password when it is the same or easy to guess', async () => {
  const server = fakeSupabase({ changePassword: { status: 400, error: 'same_password' } })
  server.keepSignedIn()
  const user = openApp('/account')
  const sheet = await openSheet(user)
  await fill(user, sheet)
  expect(await sheet.findByText(/harus beda dari yang sekarang/)).toBeVisible()

  server.state.changePassword.error = 'weak_password'
  await user.type(sheet.getByLabelText('Kata sandi baru'), 'x')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await sheet.findByRole('alert')).toHaveTextContent('mudah ditebak')
})

it('explains what is missing before anything is sent', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  const user = openApp('/account')
  const sheet = await openSheet(user)
  await user.type(sheet.getByLabelText('Kata sandi baru'), 'pendek')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(sheet.getByLabelText('Kata sandi sekarang')).toBeInvalid())
  expect(sheet.getByLabelText('Kata sandi baru')).toBeInvalid()
  expect(server.sent(path)).toEqual([])
})

it('refuses the username as a password, but takes an easy one as the current', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  const user = openApp('/account')
  const sheet = await openSheet(user)
  await user.type(sheet.getByLabelText('Kata sandi sekarang'), '12345678')
  await user.type(sheet.getByLabelText('Kata sandi baru'), 'rina-2026')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await sheet.findByText(/mudah ditebak/)).toBeVisible()
  expect(sheet.getByLabelText('Kata sandi sekarang')).toBeValid()
  expect(server.sent(path)).toEqual([])

  await user.clear(sheet.getByLabelText('Kata sandi baru'))
  await user.type(sheet.getByLabelText('Kata sandi baru'), next)
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Kata sandi diganti')).toBeVisible()
})
