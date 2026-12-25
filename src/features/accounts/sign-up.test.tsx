import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { brandFromAddress } from './brand'

async function fillSignUp(user: UserEvent, username: string, password: string) {
  await user.type(await screen.findByLabelText('Email'), 'rina@example.test')
  await user.type(screen.getByLabelText('Nama pengguna'), username)
  await user.type(screen.getByLabelText('Kata sandi'), password)
  await user.click(screen.getByRole('button', { name: 'Daftar' }))
}

it('signs up staff for the chosen brand and points them to their email', async () => {
  const server = fakeSupabase()
  const user = openApp('/sign-up')
  await user.selectOptions(await screen.findByLabelText('Brand'), 'Brand Contoh Dua')
  await fillSignUp(user, 'Rina.S', 'a-long-password')
  expect(await screen.findByRole('heading', { name: 'Cek email' })).toBeVisible()
  expect(screen.getByText('rina@example.test')).toBeVisible()
  expect(server.sent('/auth/v1/signup')[0]?.body).toMatchObject({
    email: 'rina@example.test',
    data: { username: 'rina.s', brand_subdomain: 'contoh-dua' },
  })
})

it('asks for another username when it is taken', async () => {
  const server = fakeSupabase({ takenUsernames: ['rina'] })
  const user = openApp('/sign-up')
  await fillSignUp(user, 'rina', 'a-long-password')
  expect(await screen.findByText(/sudah dipakai/)).toBeVisible()
  expect(server.sent('/auth/v1/signup')).toEqual([])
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
