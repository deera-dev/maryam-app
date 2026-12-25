import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

const current = 'gamis-lama-2025'
const next = 'gamis-biru-2026'
const change = 'PUT /auth/v1/user'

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
  const server = fakeSupabase({ answers: { [change]: () => [{ id: 'me' }] } })
  server.keepSignedIn()
  const user = openApp('/account')
  await fill(user, await openSheet(user))

  expect(await screen.findByText('Kata sandi diganti')).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(server.sent('/functions/v1/sign-in').at(-1)?.body).toEqual({
    username: 'rina',
    password: current,
  })
  expect(server.sent('/auth/v1/user').at(-1)?.body).toMatchObject({
    password: next,
    current_password: current,
  })
  expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(next)
})

it('changes nothing when the current password is wrong', async () => {
  const server = fakeSupabase({ signIn: { status: 401, error: 'invalid_credentials' } })
  server.keepSignedIn()
  const user = openApp('/account')
  const sheet = await openSheet(user)
  await fill(user, sheet)

  expect(await sheet.findByText('Kata sandi sekarang salah.')).toBeVisible()
  expect(sheet.getByLabelText('Kata sandi sekarang')).toHaveFocus()
  expect(sheet.queryByRole('alert')).not.toBeInTheDocument()
  expect(server.sent('/auth/v1/user')).toEqual([])
})

it('asks for another password when it is the same or easy to guess', async () => {
  let code = 'same_password'
  const server = fakeSupabase({
    answers: { [change]: () => [{ error_code: code, msg: 'refused' }, 422] },
  })
  server.keepSignedIn()
  const user = openApp('/account')
  const sheet = await openSheet(user)
  await fill(user, sheet)
  expect(await sheet.findByText(/harus beda dari yang sekarang/)).toBeVisible()

  code = 'weak_password'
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
  expect(server.sent('/functions/v1/sign-in')).toEqual([])
})
