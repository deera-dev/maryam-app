import type { AppClient } from '@/lib/supabase'
import { isExpectedError } from '@/shared/error-messages'
import { addWaiting, takeWaiting, type WaitingError } from './waiting-errors'

let sendWaiting: (() => Promise<void>) | null = null
let latestErrorId: string | null = null

function describeForLog(error: unknown) {
  if (typeof error !== 'object' || error === null) return { message: String(error) }
  const { code, message, name, stack } = error as Record<string, unknown>
  const text = String(message || name || 'Unknown error')
  return {
    message: code ? `${code}: ${text}` : text,
    ...(typeof stack === 'string' ? { stack } : {}),
  }
}

export function recordError(error: unknown) {
  if (isExpectedError(error)) return
  const { message, stack } = describeForLog(error)
  addWaiting({
    message: message.slice(0, 1000),
    screen: window.location.pathname,
    ...(stack ? { stack: stack.slice(0, 5000) } : {}),
    appVersion: __APP_VERSION__,
    times: 1,
  })
  sendWaiting?.()
}

export async function sendErrorsNow() {
  await sendWaiting?.()
  return latestErrorId
}

async function send(client: AppClient, waiting: WaitingError) {
  const { data, status } = await client.rpc('record_error', {
    message: waiting.message,
    screen: waiting.screen,
    app_version: waiting.appVersion,
    brand_subdomain: window.location.hostname.split('.')[0] ?? '',
    times: waiting.times,
    ...(waiting.stack ? { stack: waiting.stack } : {}),
  })
  if (status === 0 || status === 401 || status >= 500) return false
  latestErrorId = data ?? latestErrorId
  return true
}

async function sendAll(client: AppClient) {
  const { data } = await client.auth.getSession()
  if (!data.session) return
  for (let waiting = takeWaiting(); waiting; waiting = takeWaiting()) {
    if (await send(client, waiting)) continue
    addWaiting(waiting)
    return
  }
}

export function startErrorLog(client: AppClient) {
  let running: Promise<void> | null = null
  sendWaiting = () => {
    running ??= sendAll(client).finally(() => {
      running = null
    })
    return running
  }
  const start = () => void sendWaiting?.()
  const onError = (event: ErrorEvent) => recordError(event.error ?? event.message)
  const onRejection = (event: PromiseRejectionEvent) => recordError(event.reason)

  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)
  window.addEventListener('online', start)
  const { data } = client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') latestErrorId = null
    else setTimeout(start)
  })

  return () => {
    sendWaiting = null
    latestErrorId = null
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onRejection)
    window.removeEventListener('online', start)
    data.subscription.unsubscribe()
  }
}
