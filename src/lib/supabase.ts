import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { Database } from './database.types'
import type { Env } from './env'

export type AppClient = SupabaseClient<Database>

export function describeDevice(userAgent: string) {
  const system =
    [
      ['iPad', /iPad/],
      ['iPhone', /iPhone/],
      ['Android', /Android/],
      ['Windows', /Windows/],
      ['Mac', /Macintosh/],
      ['Linux', /Linux/],
    ].find(([, pattern]) => (pattern as RegExp).test(userAgent))?.[0] ?? 'Unknown'
  const browser =
    [
      ['Edge', /Edg/],
      ['Samsung Internet', /SamsungBrowser/],
      ['Firefox', /Firefox|FxiOS/],
      ['Chrome', /Chrome|CriOS/],
      ['Safari', /Safari/],
    ].find(([, pattern]) => (pattern as RegExp).test(userAgent))?.[0] ?? 'Unknown'
  return `${system}, ${browser}`
}

const largestKeptAlive = 20_000

function isSmall(body: BodyInit | null | undefined) {
  return typeof body === 'string' && body.length <= largestKeptAlive
}

export function createAppClient(env: Env): AppClient {
  const databaseUrl = `${env.VITE_SUPABASE_URL.replace(/\/$/, '')}/rest/v1/`

  const fetchWithOrigin: typeof fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input)
    if (!url.startsWith(databaseUrl)) return fetch(input, init)
    const headers = new Headers(init?.headers)
    headers.set('x-device', describeDevice(navigator.userAgent))
    headers.set('x-app-version', __APP_VERSION__)
    const outlivesPage = url.endsWith('_draft') && isSmall(init?.body)
    return fetch(input, {
      ...init,
      headers,
      ...(outlivesPage ? { keepalive: true } : {}),
    })
  }

  return createClient<Database>(
    env.VITE_SUPABASE_URL,
    env.VITE_SUPABASE_PUBLISHABLE_KEY,
    {
      global: { fetch: fetchWithOrigin },
    },
  )
}

const ClientContext = createContext<AppClient | null>(null)

export const ClientProvider = ClientContext.Provider

export function useClient() {
  const client = useContext(ClientContext)
  if (!client) throw new Error('useClient needs a ClientProvider')
  return client
}
