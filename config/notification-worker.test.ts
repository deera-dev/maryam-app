import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'

const code = readFileSync('public/notification-worker.js', 'utf8')
type Page = ReturnType<typeof openPage>

function openPage(answers = true) {
  return {
    focus: vi.fn(async () => undefined),
    navigate: vi.fn(async () => undefined),
    postMessage: vi.fn((_message: unknown, ports?: MessagePort[]) => {
      if (answers) ports?.[0]?.postMessage('opened')
    }),
  }
}

function startWorker(pages: Page[] = []) {
  const listeners: Record<string, (event: object) => void> = {}
  const self = {
    addEventListener: (name: string, listener: (event: object) => void) => {
      listeners[name] = listener
    },
    skipWaiting: vi.fn(),
    registration: { showNotification: vi.fn(async () => undefined) },
    clients: {
      claim: vi.fn(async () => undefined),
      matchAll: vi.fn(async () => pages),
      openWindow: vi.fn(async () => undefined),
    },
  }
  new Function('self', code)(self)
  const send = async (name: string, event: object = {}) => {
    let work: unknown
    listeners[name]?.({
      ...event,
      waitUntil: (waited: unknown) => {
        work = waited
      },
    })
    await work
  }
  const press = (path: string) =>
    send('notificationclick', { notification: { close: vi.fn(), data: { path } } })
  return { self, send, press }
}

const message = {
  title: 'Ringkasan Sabtu, 26 Des',
  body: '4 nota toko.',
  tag: 'one',
  path: '/notifications/one',
}

afterEach(() => vi.useRealTimers())

it('takes over at once', async () => {
  const { self, send } = startWorker()
  await send('install')
  await send('activate')
  expect(self.skipWaiting).toHaveBeenCalledOnce()
  expect(self.clients.claim).toHaveBeenCalledOnce()
})

it('shows a message and tells the open app', async () => {
  const page = openPage()
  const { self, send } = startWorker([page])
  await send('push', { data: { json: () => message } })
  expect(self.registration.showNotification).toHaveBeenCalledWith(
    message.title,
    expect.objectContaining({
      body: message.body,
      tag: 'one',
      data: { path: message.path },
    }),
  )
  expect(page.postMessage).toHaveBeenCalledWith({ kind: 'arrived' })
})

it('still shows something when the message cannot be read', async () => {
  const { self, send } = startWorker()
  await send('push', { data: null })
  expect(self.registration.showNotification).toHaveBeenCalledWith(
    'Notifikasi',
    expect.objectContaining({ data: { path: '/notifications' } }),
  )
})

it('opens the app when it is closed', async () => {
  const { self, press } = startWorker()
  await press(message.path)
  expect(self.clients.openWindow).toHaveBeenCalledWith(message.path)
})

it('asks the open app to show the page', async () => {
  const page = openPage()
  const { self, press } = startWorker([page])
  await press(message.path)
  expect(page.focus).toHaveBeenCalledOnce()
  expect(page.postMessage).toHaveBeenCalledWith(
    { kind: 'open', path: message.path },
    expect.any(Array),
  )
  expect(page.navigate).not.toHaveBeenCalled()
  expect(self.clients.openWindow).not.toHaveBeenCalled()
})

it('loads the page itself when the app does not answer', async () => {
  vi.useFakeTimers()
  const page = openPage(false)
  const { press } = startWorker([page])
  const pressed = press(message.path)
  await vi.advanceTimersByTimeAsync(2000)
  await pressed
  expect(page.navigate).toHaveBeenCalledWith(message.path)
})
