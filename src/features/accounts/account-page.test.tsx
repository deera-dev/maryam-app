import { screen, waitFor } from '@testing-library/react'
import { act } from 'react'
import { expect, it, vi } from 'vitest'
import { applyDisplayChoice } from '@/shared/display/display-choice'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

const { dataset } = document.documentElement

it('switches between light, dark and what the phone uses', async () => {
  fakeSupabase().keepSignedIn()
  const user = openApp('/account')
  await user.click(await screen.findByRole('button', { name: /Tampilan.*Ikut HP/ }))
  await user.click(await screen.findByRole('button', { name: 'Gelap' }))
  expect(await screen.findByRole('button', { name: /Tampilan.*Gelap/ })).toBeVisible()
  expect(dataset.theme).toBe('dark')

  delete dataset.theme
  applyDisplayChoice()
  expect(dataset.theme).toBe('dark')

  await user.click(screen.getByRole('button', { name: /Tampilan.*Gelap/ }))
  await user.click(await screen.findByRole('button', { name: 'Ikut HP' }))
  await waitFor(() => expect(dataset.theme).toBeUndefined())
})

it('makes the text larger and remembers it', async () => {
  fakeSupabase().keepSignedIn()
  const user = openApp('/account')
  await user.click(await screen.findByLabelText('Teks besar'))
  expect(dataset.text).toBe('large')
  delete dataset.text
  applyDisplayChoice()
  expect(dataset.text).toBe('large')
  await user.click(screen.getByLabelText('Teks besar'))
  expect(dataset.text).toBeUndefined()
})

it('closes a sheet with the back button before leaving the page', async () => {
  fakeSupabase().keepSignedIn()
  const user = openApp('/')
  await user.click(await screen.findByRole('link', { name: 'Akun' }))
  await user.click(await screen.findByRole('button', { name: /Tampilan/ }))
  expect(await screen.findByRole('dialog', { name: 'Tampilan' })).toBeVisible()

  act(() => user.history.back())
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.getByRole('heading', { name: 'Akun' })).toBeVisible()

  act(() => user.history.back())
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
})

it('leaves the page alone when the close button is tapped twice', async () => {
  fakeSupabase().keepSignedIn()
  const user = openApp('/')
  await user.click(await screen.findByRole('link', { name: 'Akun' }))
  await user.click(await screen.findByRole('button', { name: /Tampilan/ }))
  const close = await screen.findByRole('button', { name: 'Tutup' })
  act(() => {
    close.click()
    close.click()
  })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.getByRole('heading', { name: 'Akun' })).toBeVisible()
})

it('needs one back press after a sheet was closed by hand', async () => {
  fakeSupabase().keepSignedIn()
  const user = openApp('/')
  await user.click(await screen.findByRole('link', { name: 'Akun' }))
  await user.click(await screen.findByRole('button', { name: /Tampilan/ }))
  await user.click(await screen.findByRole('button', { name: 'Tutup' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  act(() => user.history.back())
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
})

it('stays on the home page when back is pressed on a phone', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  fakeSupabase().keepSignedIn()
  const user = openApp('/')
  await screen.findByRole('heading', { name: 'Beranda' })
  await waitFor(() => expect(user.history.length).toBe(2))
  act(() => user.history.back())
  await waitFor(() => expect(user.history.location.state.staysHome).toBe(true))
  expect(screen.getByRole('heading', { name: 'Beranda' })).toBeVisible()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})

it('opens another page from the home page on a phone', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  fakeSupabase().keepSignedIn()
  const user = openApp('/')
  await waitFor(() => expect(user.history.location.state.staysHome).toBe(true))
  await user.click(screen.getByRole('link', { name: 'Akun' }))
  expect(await screen.findByRole('heading', { name: 'Akun' })).toBeVisible()
  await waitFor(() => expect(user.history.location.pathname).toBe('/account'))
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})

it('needs a signed-in account', async () => {
  fakeSupabase()
  openApp('/account')
  expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeVisible()
})
