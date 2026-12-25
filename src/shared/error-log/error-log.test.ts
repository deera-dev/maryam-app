import { screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createAppClient } from '@/lib/supabase'
import { fakeSupabase, openApp, serverAddress } from '../../../tests/fake-supabase'
import { recordError, sendErrorsNow, startErrorLog } from './error-log'

const path = '/rest/v1/rpc/record_error'
let stop = () => {}
afterEach(() => stop())

function startSignedIn(overrides: Parameters<typeof fakeSupabase>[0] = {}) {
  const server = fakeSupabase(overrides)
  server.keepSignedIn()
  start()
  return server
}

function start() {
  const client = createAppClient({
    VITE_SUPABASE_URL: serverAddress(),
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  })
  stop = startErrorLog(client)
}

it('sends an unknown error with its screen and version', async () => {
  const server = startSignedIn()
  recordError(Object.assign(new Error('Column is gone'), { code: '42703' }))
  await waitFor(() => expect(server.sent(path)).toHaveLength(1))
  expect(server.sent(path)[0]?.body).toMatchObject({
    message: '42703: Column is gone',
    screen: '/',
    app_version: __APP_VERSION__,
    times: 1,
  })
})

it('leaves out errors that staff can solve themselves', async () => {
  const server = startSignedIn()
  recordError({ code: 'invalid_credentials' })
  recordError(new TypeError('Failed to fetch'))
  await sendErrorsNow()
  expect(server.sent(path)).toHaveLength(0)
})

it('hears errors that nobody caught', async () => {
  const server = startSignedIn()
  window.dispatchEvent(new ErrorEvent('error', { error: new Error('Broken button') }))
  window.dispatchEvent(
    Object.assign(new Event('unhandledrejection'), { reason: 'Broken promise' }),
  )
  await waitFor(() => expect(server.sent(path)).toHaveLength(2))
  expect(
    server.sent(path).map(({ body }) => (body as { message: string }).message),
  ).toEqual(['Broken button', 'Broken promise'])
})

it('keeps errors on the phone while the internet is gone', async () => {
  const server = startSignedIn({ offline: true })
  recordError(new Error('Lost'))
  recordError(new Error('Lost'))
  await sendErrorsNow()
  server.state.offline = false
  window.dispatchEvent(new Event('online'))
  await waitFor(() => expect(server.sent(path)).toHaveLength(1))
  expect(server.sent(path)[0]?.body).toMatchObject({ message: 'Lost', times: 2 })
})

it('keeps errors when the database is down, and drops what it refuses', async () => {
  const server = startSignedIn({ recordError: { status: 503, id: '' } })
  recordError(new Error('First'))
  await sendErrorsNow()
  server.state.recordError.status = 400
  await sendErrorsNow()
  const tries = server.sent(path).length
  await sendErrorsNow()
  expect(server.sent(path)).toHaveLength(tries)
})

it('holds errors from before signing in until someone signs in', async () => {
  const server = fakeSupabase()
  start()
  recordError(new Error('On the sign-in page'))
  expect(await sendErrorsNow()).toBeNull()
  expect(server.sent(path)).toHaveLength(0)
  stop()
  server.keepSignedIn()
  start()
  await waitFor(() => expect(server.sent(path)).toHaveLength(1))
  expect(await sendErrorsNow()).toBe(server.state.recordError.id)
})

it('ignores broken data on the phone and never keeps more than twenty', async () => {
  const server = fakeSupabase()
  localStorage.setItem('maryam-errors', '{broken')
  for (let place = 1; place <= 25; place++) recordError(new Error(`Error ${place}`))
  recordError(null)
  server.keepSignedIn()
  start()
  await waitFor(() => expect(server.sent(path)).toHaveLength(20))
  expect(server.sent(path).at(-1)?.body).toMatchObject({ message: 'null' })
})

it('records an error of a request that the app makes', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  const original = globalThis.fetch
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    String(input).includes('my_account')
      ? Promise.resolve(
          Response.json({ code: 'XX000', message: 'boom' }, { status: 400 }),
        )
      : original(input, init),
  )
  openApp('/')
  await screen.findByRole('button', { name: 'Coba lagi' }, { timeout: 4000 })
  await waitFor(() => expect(server.sent(path).length).toBeGreaterThan(0))
  expect(server.sent(path)[0]?.body).toMatchObject({ message: 'XX000: boom' })
})
