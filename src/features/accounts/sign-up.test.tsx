import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { brandFromAddress } from './brand'

async function fillSignUp(user: UserEvent, username: string, password: string) {
  await user.type(await screen.findByLabelText('Nama pengguna'), username)
  await user.type(screen.getByLabelText('Kata sandi'), password)
  await user.click(screen.getByRole('button', { name: 'Daftar' }))
}

it('signs up staff for the chosen brand and lets them wait for approval', async () => {
  const server = fakeSupabase()
  const user = openApp('/sign-up')
  await user.selectOptions(await screen.findByLabelText('Brand'), 'Brand Contoh Dua')
  await fillSignUp(user, 'Rina.S', 'a-long-password')
  expect(await screen.findByRole('heading', { name: 'Menunggu disetujui' })).toBeVisible()
  expect(server.sent('/functions/v1/sign-up')[0]?.body).toEqual({
    username: 'rina.s',
    password: 'a-long-password',
    brand_subdomain: 'contoh-dua',
  })
})

it('asks for another username when it is taken', async () => {
  const server = fakeSupabase({ signUp: { status: 409, error: 'username_taken' } })
  const user = openApp('/sign-up')
  await fillSignUp(user, 'rina', 'a-long-password')
  expect(await screen.findByText(/sudah dipakai/)).toBeVisible()
  expect(screen.getByLabelText('Nama pengguna')).toHaveFocus()
  expect(server.sent('/functions/v1/sign-in')).toEqual([])
})

it('says what to do when too many people signed up from here', async () => {
  fakeSupabase({ signUp: { status: 429, error: 'too_many_sign_ups' } })
  const user = openApp('/sign-up')
  await fillSignUp(user, 'rina', 'a-long-password')
  expect(await screen.findByRole('alert')).toHaveTextContent(
    /minta owner membuatkan akun/,
  )
})

it('leads to the sign-in page when the account is made but signing in fails', async () => {
  fakeSupabase({ signIn: { status: 500, error: 'unavailable' } })
  const user = openApp('/sign-up')
  await fillSignUp(user, 'rina', 'a-long-password')
  expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeVisible()
})

it('explains what is wrong under each field', async () => {
  const server = fakeSupabase()
  const user = openApp('/sign-up')
  await fillSignUp(user, 'r!', 'short')
  expect(await screen.findByText(/Isi 3 sampai 30/)).toBeVisible()
  expect(screen.getByText(/Kata sandi terlalu pendek/)).toBeVisible()
  expect(server.requests).toEqual([])
})

it.each([
  ['maryam.bynamed.com', 'maryam'],
  ['ameena.bynamed.com', 'ameena'],
  ['maryam-dev.bynamed.com', null],
  ['127.0.0.1', null],
])('%s opens brand %s', (hostname, brand) => {
  expect(brandFromAddress(hostname)).toBe(brand)
})
