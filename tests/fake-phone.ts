import { vi } from 'vitest'
import { openNotices } from './fake-notifications'

type Answers = Parameters<typeof openNotices>[2]
export const endpoint = 'https://fcm.googleapis.com/fcm/send/example'

export function holdPhone({
  permission = 'default' as NotificationPermission,
  answer = 'granted' as NotificationPermission,
  isSubscribed = false,
} = {}) {
  const phone = { isSubscribed, permission }
  const workers = new EventTarget()
  const subscription = {
    endpoint,
    toJSON: () => ({ endpoint, keys: { p256dh: 'public', auth: 'secret' } }),
    unsubscribe: vi.fn(async () => {
      phone.isSubscribed = false
    }),
  }
  const pushManager = {
    getSubscription: async () => (phone.isSubscribed ? subscription : null),
    subscribe: vi.fn(async (_options: PushSubscriptionOptionsInit) => {
      phone.isSubscribed = true
      return subscription
    }),
  }
  const register = vi.fn(async () => undefined)
  vi.stubGlobal('PushManager', class {})
  vi.stubGlobal('Notification', {
    get permission() {
      return phone.permission
    },
    requestPermission: async () => {
      phone.permission = answer
      return answer
    },
  })
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: Object.assign(workers, {
      register,
      ready: Promise.resolve({ pushManager }),
      getRegistration: async () => ({ pushManager }),
    }),
  })
  return { phone, workers, subscription, pushManager, register }
}

export function openPhone(answers: Answers = {}) {
  return openNotices('/notifications', undefined, {
    'POST /rest/v1/rpc/keep_push_device': () => [true],
    'POST /rest/v1/rpc/get_push_key': () => ['AQID_-8'],
    'POST /rest/v1/rpc/save_push_device': () => [null, 204],
    'POST /rest/v1/rpc/remove_push_device': () => [null, 204],
    'POST /rest/v1/rpc/try_push_device': () => [null, 204],
    ...answers,
  })
}

export const arrival = () => new MessageEvent('message', { data: { kind: 'arrived' } })

export function dropPhone() {
  Reflect.deleteProperty(navigator, 'serviceWorker')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
}
