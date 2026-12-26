import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  arrival,
  dropPhone,
  endpoint,
  holdPhone,
  openPhone,
} from '../../../tests/fake-phone'

const turnOn = { name: 'Nyalakan notifikasi' }

beforeEach(() => localStorage.clear())
afterEach(dropPhone)

it('turns this phone on, tries it and turns it off', async () => {
  const { pushManager, subscription, register, workers } = holdPhone()
  const { user, lastBody } = openPhone()
  await user.click(await screen.findByRole('button', turnOn))
  await user.click(await screen.findByRole('button', { name: 'Coba kirim' }))
  expect(await screen.findByText(/tunggu paling lama 15 detik/)).toBeVisible()
  act(() => workers.dispatchEvent(arrival()))
  expect(await screen.findByText('Sudah sampai di perangkat ini.')).toBeVisible()
  expect(register).toHaveBeenCalledWith('/notification-worker.js')
  expect(pushManager.subscribe).toHaveBeenCalledWith({
    userVisibleOnly: true,
    applicationServerKey: new Uint8Array([1, 2, 3, 255, 239]),
  })
  expect(lastBody('save_push_device')).toMatchObject({
    endpoint,
    public_key: 'public',
    auth_secret: 'secret',
  })
  expect(lastBody('try_push_device')).toMatchObject({ endpoint })
  await user.click(screen.getByRole('button', { name: 'Matikan' }))
  expect(await screen.findByRole('button', turnOn)).toBeVisible()
  expect(lastBody('remove_push_device')).toMatchObject({ endpoint })
  expect(subscription.unsubscribe).toHaveBeenCalled()
})

it('says so when the person refuses', async () => {
  holdPhone({ answer: 'denied' })
  const { user, server } = openPhone()
  await user.click(await screen.findByRole('button', turnOn))
  expect(await screen.findByText(/Diblokir di perangkat ini/)).toBeVisible()
  expect(server.sent('/rest/v1/rpc/get_push_key')).toHaveLength(0)
})

it('waits when the keys are not made yet', async () => {
  holdPhone()
  const { user } = openPhone({ 'POST /rest/v1/rpc/get_push_key': () => [null] })
  await user.click(await screen.findByRole('button', turnOn))
  expect(await screen.findByText(/Notifikasi belum siap/)).toBeVisible()
})

it('keeps nothing on the phone when saving it fails', async () => {
  const { phone } = holdPhone()
  const { user } = openPhone({
    'POST /rest/v1/rpc/save_push_device': () => [{ message: 'down', code: 'XX000' }, 500],
  })
  await user.click(await screen.findByRole('button', turnOn))
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(phone.isSubscribed).toBe(false)
})

it('stops a phone that belonged to someone else', async () => {
  const { subscription } = holdPhone({ permission: 'granted', isSubscribed: true })
  openPhone({ 'POST /rest/v1/rpc/keep_push_device': () => [false] })
  expect(await screen.findByRole('button', turnOn)).toBeVisible()
  expect(subscription.unsubscribe).toHaveBeenCalledOnce()
})

it('turns the phone off when signing out', async () => {
  const { phone } = holdPhone({ permission: 'granted', isSubscribed: true })
  const { user, lastBody } = openPhone()
  await screen.findByRole('button', { name: 'Coba kirim' })
  await act(() => user.history.push('/account'))
  await user.click(await screen.findByRole('button', { name: 'Keluar' }))
  await screen.findByRole('button', { name: 'Masuk' })
  expect(lastBody('remove_push_device')).toMatchObject({ endpoint })
  expect(phone.isSubscribed).toBe(false)
})

it('opens the page of a pressed message and answers the phone', async () => {
  const { workers } = holdPhone()
  const { user, server } = openPhone()
  await screen.findByRole('button', turnOn)
  const counted = server.sent('/rest/v1/rpc/count_unread_notifications').length
  const { port1, port2 } = new MessageChannel()
  const answered = new Promise((resolve) => {
    port1.onmessage = ({ data }) => resolve(data)
  })
  act(() => {
    workers.dispatchEvent(arrival())
    workers.dispatchEvent(
      new MessageEvent('message', {
        data: { kind: 'open', path: '/notifications/summary' },
        ports: [port2],
      }),
    )
  })
  expect(await answered).toBe('opened')
  await waitFor(() => expect(user.history.location.pathname).toBe('/daily-summary'))
  expect(server.sent('/rest/v1/rpc/count_unread_notifications').length).toBeGreaterThan(
    counted,
  )
  port1.close()
})

it('says when this browser cannot do it', async () => {
  openPhone()
  expect(await screen.findByText(/Coba lewat Chrome/)).toBeVisible()
})

it('explains installing first on an iPhone', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Safari/604.1',
  )
  const { user } = openPhone()
  await user.click(await screen.findByRole('button', { name: 'Pasang di HP' }))
  expect(await screen.findByText(/Tambah ke Layar Utama/)).toBeVisible()
})
