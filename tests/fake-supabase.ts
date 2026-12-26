import { createMemoryHistory } from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createElement } from 'react'
import { vi } from 'vitest'
import { App } from '@/app/app'
import type { Database } from '@/lib/database.types'
import { createAppClient } from '@/lib/supabase'
import type { StaffBrand } from '@/shared/current-staff'

let servers = 0
export const serverAddress = () => `http://supabase.test:${3000 + servers}`
export const passwordRequestToken = 'a'.repeat(64)
const userId = '00000000-0000-4000-8000-000000000001'

export function sampleBrand(changes: Partial<StaffBrand> = {}): StaffBrand {
  return {
    id: '20000000-0000-4000-8000-000000000001',
    name: 'Brand Contoh Satu',
    subdomain: 'contoh-satu',
    primary_color: '#be638a',
    session_timeout_minutes: 30,
    is_owner: false,
    roles: ['cashier'],
    permissions: [],
    ...changes,
  }
}

const defaults = {
  account: {
    id: 'me',
    username: 'rina',
    full_name: null as string | null,
    status: 'active' as 'active' | 'pending' | 'closed',
    must_change_password: false,
  },
  brands: [sampleBrand()] as StaffBrand[],
  waiting: [] as {
    kind: Database['public']['Enums']['waiting_kind']
    amount: number
  }[],
  unread: 0,
  signIn: { status: 200, error: '' },
  signUp: { status: 201, error: '' },
  changePassword: { status: 200, error: '' },
  passwordRequest: { status: 200, error: '', state: 'waiting' },
  recordError: { status: 200, id: '30000000-0000-4000-8000-000000000001' },
  offline: false,
  answers: {} as Record<
    string,
    (body: never, query: URLSearchParams) => [unknown, number?]
  >,
}

function encode(value: unknown) {
  return btoa(JSON.stringify(value)).replace(/=+$/, '')
}

export function fakeSupabase(overrides: Partial<typeof defaults> = {}) {
  servers += 1
  const { origin } = new URL(serverAddress())
  const { answers, ...plain } = defaults
  const state = { ...structuredClone(plain), answers: { ...answers }, ...overrides }
  const requests: { method: string; path: string; body: unknown; headers: Headers }[] = []

  const user = () => ({
    id: userId,
    aud: 'authenticated',
    app_metadata: {},
    user_metadata: {},
    created_at: '2026-12-25T00:00:00Z',
  })
  const session = () => {
    const expires = Math.floor(Date.now() / 1000) + 3600
    const claims = { sub: userId, exp: expires, aal: 'aal1' }
    return {
      access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.c2ln`,
      refresh_token: 'refresh',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: expires,
      user: user(),
    }
  }

  const routes: Record<string, () => [unknown, number?]> = {
    'POST /functions/v1/sign-in': () =>
      state.signIn.status === 200
        ? [session()]
        : [{ error: state.signIn.error }, state.signIn.status],
    'POST /functions/v1/sign-up': () => {
      state.account.status = 'pending'
      return [{ error: state.signUp.error }, state.signUp.status]
    },
    'POST /functions/v1/change-password': () => {
      const { status, error } = state.changePassword
      if (status !== 200) return [{ error }, status]
      state.account.must_change_password = false
      return [session()]
    },
    'POST /functions/v1/forgot-password': () => {
      const { status, error, state: progress } = state.passwordRequest
      if (status !== 200) return [{ error }, status]
      return [{ token: passwordRequestToken, code: '0482', status: progress }]
    },
    'GET /auth/v1/user': () => [user()],
    'POST /auth/v1/logout': () => [null, 204],
    'POST /rest/v1/rpc/my_account': () => [[state.account]],
    'POST /rest/v1/rpc/record_error': () => [
      state.recordError.id,
      state.recordError.status,
    ],
    'POST /rest/v1/rpc/my_brands': () => [state.brands],
    'GET /rest/v1/print_offsets': () => [[]],
    'POST /rest/v1/rpc/my_waiting_work': () => [state.waiting],
    'POST /rest/v1/rpc/count_unread_notifications': () => [state.unread],
    'POST /rest/v1/rpc/get_key_numbers': () => [
      [{ sales_today: 0, cash: 0, low_supplies: 0, profit_this_month: 0 }],
    ],
  }

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { origin: asked, pathname: path, searchParams } = new URL(String(input))
    if (state.offline || asked !== origin) throw new TypeError('Failed to fetch')
    const method = init?.method ?? 'GET'
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
    requests.push({ method, path, body, headers: new Headers(init?.headers) })

    const answer = state.answers[`${method} ${path}`] ?? routes[`${method} ${path}`]
    if (!answer) throw new Error(`No answer for ${method} ${path}`)
    const [data, status = 200] = answer(body as never, searchParams)
    return status === 204
      ? new Response(null, { status })
      : Response.json(data, { status })
  })

  return {
    state,
    requests,
    sent: (path: string) => requests.filter((request) => request.path === path),
    keepSignedIn: () =>
      localStorage.setItem('sb-supabase-auth-token', JSON.stringify(session())),
  }
}

export function openApp(path: string) {
  const client = createAppClient({
    VITE_SUPABASE_URL: serverAddress(),
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  })
  const history = createMemoryHistory({ initialEntries: [path] })
  render(createElement(App, { client, history }))
  return Object.assign(userEvent.setup(), { history })
}

export async function openAccount(user: UserEvent) {
  const bar = await screen.findByRole('navigation', { name: 'Menu bawah' })
  await user.click(within(bar).getByRole('link', { name: 'Akun' }))
}
