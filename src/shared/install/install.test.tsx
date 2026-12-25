import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { watchInstall } from './install-way'

watchInstall()

const phones = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36',
}

function holdPhone(name: keyof typeof phones) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(phones[name])
}

function offerPrompt() {
  const prompt = vi.fn(async () => undefined)
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
  })
  act(() => {
    window.dispatchEvent(event)
  })
  return { prompt, event }
}

const install = { name: 'Pasang di HP' }

afterEach(() => {
  act(() => {
    window.dispatchEvent(new Event('appinstalled'))
  })
  vi.restoreAllMocks()
  localStorage.clear()
})

it.each([
  ['iphone', /Tambah ke Layar Utama/],
  ['android', /Instal aplikasi/],
] as const)('shows the steps before signing in on %s', async (phone, step) => {
  holdPhone(phone)
  fakeSupabase()
  const user = openApp('/sign-in')
  await user.click(await screen.findByRole('button', install))
  expect(await screen.findByText(step)).toBeVisible()
  act(() => user.history.back())
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

it('uses the prompt of the browser when it offers one, then hides once installed', async () => {
  holdPhone('android')
  fakeSupabase().keepSignedIn()
  const user = openApp('/account')
  await screen.findByRole('button', install)
  const { prompt, event } = offerPrompt()
  expect(event.defaultPrevented).toBe(true)
  await user.click(screen.getByRole('button', install))
  expect(prompt).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  act(() => {
    window.dispatchEvent(new Event('appinstalled'))
  })
  expect(screen.queryByRole('button', install)).not.toBeInTheDocument()
})

it('stays hidden inside the installed app and on a browser that cannot install', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/account')
  await screen.findByRole('button', { name: 'Keluar' })
  expect(screen.queryByRole('button', install)).not.toBeInTheDocument()

  holdPhone('iphone')
  vi.stubGlobal('matchMedia', (media: string) => ({ matches: /standalone/.test(media) }))
  openApp('/account')
  await waitFor(() =>
    expect(screen.getAllByRole('button', { name: 'Keluar' })).toHaveLength(2),
  )
  expect(screen.queryByRole('button', install)).not.toBeInTheDocument()
  vi.stubGlobal('matchMedia', (media: string) => ({ matches: false, media }))
})
