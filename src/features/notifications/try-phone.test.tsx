import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { arrival, dropPhone, holdPhone, openPhone } from '../../../tests/fake-phone'

beforeEach(() => localStorage.clear())
afterEach(dropPhone)

it.each([
  ['MacIntel', 'Mac ini', /System Settings/],
  ['Win32', 'komputer ini', /Settings, pilih System/],
])('names the computer behind a phone view (%s)', async (platform, place, step) => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform)
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone)')
  const { workers } = holdPhone({ permission: 'granted', isSubscribed: true })
  const { user } = openPhone()
  expect(await screen.findByText(new RegExp(`Menyala di ${place}`))).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Coba kirim' }))
  await screen.findByText(/tunggu paling lama/)
  act(() => workers.dispatchEvent(arrival()))
  await user.click(await screen.findByRole('button', { name: 'Tidak muncul di layar?' }))
  expect(await screen.findByText(step)).toBeVisible()
})

it('shows what to check when nothing arrives', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Android 16)')
  holdPhone({ permission: 'granted', isSubscribed: true })
  const { user } = openPhone()
  const button = await screen.findByRole('button', { name: 'Coba kirim' })
  vi.useFakeTimers({ shouldAdvanceTime: true })
  await user.click(button)
  await screen.findByText(/tunggu paling lama/)
  await act(() => vi.advanceTimersByTimeAsync(15_000))
  vi.useRealTimers()
  expect(await screen.findByText(/Belum sampai di HP ini/)).toBeVisible()
  expect(screen.getByText(/Pastikan internet menyala/)).toBeVisible()
  expect(screen.getByText(/Penghemat Baterai/)).toBeVisible()
})

it('names an iPhone', async () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('iPhone')
  Object.assign(navigator, { standalone: true })
  Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })
  holdPhone({ permission: 'granted', isSubscribed: true })
  openPhone()
  expect(await screen.findByText(/Menyala di iPhone atau iPad ini/)).toBeVisible()
  Reflect.deleteProperty(navigator, 'standalone')
  Reflect.deleteProperty(navigator, 'maxTouchPoints')
})

it('says why nothing could be sent', async () => {
  holdPhone({ permission: 'granted', isSubscribed: true })
  const { user } = openPhone({
    'POST /rest/v1/rpc/try_push_device': () => [{ message: 'down', code: 'XX000' }, 500],
  })
  await user.click(await screen.findByRole('button', { name: 'Coba kirim' }))
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.queryByText(/Belum sampai/)).toBeNull()
})
