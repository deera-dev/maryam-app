const patience = 1500

const readMessage = ({ data }) => {
  try {
    return data.json()
  } catch {
    return {}
  }
}

const openWindows = () =>
  self.clients.matchAll({ type: 'window', includeUncontrolled: true })

const showMessage = async (event) => {
  const { title, body, tag, path } = readMessage(event)
  await self.registration.showNotification(title || 'Notifikasi', {
    body,
    tag,
    icon: '/icon-192.png',
    badge: '/notification-badge.png',
    data: { path: path || '/notifications' },
  })
  for (const page of await openWindows()) page.postMessage({ kind: 'arrived' })
}

const askPage = (page, path) =>
  new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => resolve(true)
    setTimeout(() => resolve(false), patience)
    page.postMessage({ kind: 'open', path }, [port2])
  })

const openPath = async (path) => {
  const [page] = await openWindows()
  if (!page) return self.clients.openWindow(path)
  await page.focus().catch(() => null)
  if (await askPage(page, path)) return page
  return page.navigate(path).catch(() => self.clients.openWindow(path))
}

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('push', (event) => event.waitUntil(showMessage(event)))
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openPath(event.notification.data.path))
})
