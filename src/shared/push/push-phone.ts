import type { AppClient } from '@/lib/supabase'

export type PhoneState = 'unsupported' | 'blocked' | 'off' | 'on'

const workerAddress = '/notification-worker.js'
const patience = 15_000

export class PushNotReadyError extends Error {
  override name = 'PushNotReadyError'
  code = 'push_not_ready'
}

function isSupported() {
  return (
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  )
}

async function findSubscription() {
  if (!isSupported()) return null
  const registration = await navigator.serviceWorker.getRegistration('/')
  return (await registration?.pushManager.getSubscription()) ?? null
}

function toBytes(key: string) {
  const plain = atob(key.replaceAll('-', '+').replaceAll('_', '/'))
  return Uint8Array.from(plain, (letter) => letter.charCodeAt(0))
}

export async function readPhoneState(client: AppClient): Promise<PhoneState> {
  if (!isSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  const subscription = await findSubscription()
  if (!subscription || Notification.permission !== 'granted') return 'off'
  const { data: isKept, error } = await client.rpc('keep_push_device', {
    endpoint: subscription.endpoint,
  })
  if (error) throw error
  if (isKept) return 'on'
  await subscription.unsubscribe()
  return 'off'
}

export async function turnOnPhone(client: AppClient, brandId: string) {
  if ((await Notification.requestPermission()) !== 'granted') return
  const { data: key, error } = await client.rpc('get_push_key')
  if (error) throw error
  if (!key) throw new PushNotReadyError()

  await navigator.serviceWorker.register(workerAddress)
  const { pushManager } = await navigator.serviceWorker.ready
  const earlier = await pushManager.getSubscription()
  await earlier?.unsubscribe()
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: toBytes(key),
  })
  const { endpoint, keys } = subscription.toJSON()
  const saved = await client.rpc('save_push_device', {
    brand_id: brandId,
    endpoint: endpoint ?? '',
    public_key: keys?.p256dh ?? '',
    auth_secret: keys?.auth ?? '',
  })
  if (!saved.error) return
  await subscription.unsubscribe()
  throw saved.error
}

export async function turnOffPhone(client: AppClient) {
  const subscription = await findSubscription()
  if (!subscription) return
  const { error } = await client.rpc('remove_push_device', {
    endpoint: subscription.endpoint,
  })
  await subscription.unsubscribe()
  if (error) throw error
}

export async function tryPhone(client: AppClient) {
  const subscription = await findSubscription()
  const stopped = new AbortController()
  const arrived = new Promise<boolean>((resolve) => {
    navigator.serviceWorker.addEventListener(
      'message',
      ({ data }) => data?.kind === 'arrived' && resolve(true),
      { signal: stopped.signal },
    )
    stopped.signal.addEventListener('abort', () => resolve(false))
  })
  const { error } = await client.rpc('try_push_device', {
    endpoint: subscription?.endpoint ?? '',
  })
  const timer = setTimeout(() => stopped.abort(), error ? 0 : patience)
  const hasArrived = await arrived
  clearTimeout(timer)
  stopped.abort()
  if (error) throw error
  return hasArrived
}
