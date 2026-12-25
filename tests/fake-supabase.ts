import { createMemoryHistory } from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createElement } from 'react'
import { vi } from 'vitest'
import { App } from '@/app/app'
import { createAppClient } from '@/lib/supabase'
import type { StaffBrand } from '@/shared/current-staff'

const url = 'http://supabase.test'
const userId = '00000000-0000-4000-8000-000000000001'

export function sampleBrand(changes: Partial<StaffBrand> = {}): StaffBrand {
  return {
    id: '20000000-0000-4000-8000-000000000001',
    name: 'Brand Contoh Satu',
    subdomain: 'contoh-satu',
    primary_color: '#7a4b5d',
    session_timeout_minutes: 30,
    is_owner: false,
    roles: ['cashier'],
    ...changes,
  }
}

const defaults = {
  account: {
    username: 'rina',
    full_name: null as string | null,
    status: 'active' as 'active' | 'pending' | 'closed',
  },
  openedFromEmailMinutesAgo: null as number | null,
  brands: [sampleBrand()] as StaffBrand[],
  waiting: [] as { kind: 'staff_approval'; amount: number }[],
  takenUsernames: [] as string[],
  signIn: { status: 200, error: '' },
  recordError: { status: 200, id: '30000000-0000-4000-8000-000000000001' },
  reportProblem: {
    status: 200,
    answer: '40000000-0000-4000-8000-000000000001' as unknown,
  },
  offline: false,
}

function encode(value: unknown) {
  return btoa(JSON.stringify(value)).replace(/=+$/, '')
}

export function fakeSupabase(overrides: Partial<typeof defaults> = {}) {
  const state = { ...structuredClone(defaults), ...overrides }
  const requests: { method: string; path: string; body: unknown; headers: Headers }[] = []

  const user = () => ({
    id: userId,
    aud: 'authenticated',
    email: 'rina@example.test',
    app_metadata: {},
    user_metadata: {},
    created_at: '2026-12-25T00:00:00Z',
  })
  const session = () => {
    const expires = Math.floor(Date.now() / 1000) + 3600
    const minutes = state.openedFromEmailMinutesAgo
    const opened = Math.floor(Date.now() / 1000) - (minutes ?? 0) * 60
    const amr = [{ method: minutes === null ? 'password' : 'otp', timestamp: opened }]
    const claims = { sub: userId, exp: expires, aal: 'aal1', amr }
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
    'GET /auth/v1/user': () => [user()],
    'PUT /auth/v1/user': () => [user()],
    'POST /auth/v1/signup': () => [user()],
    'POST /auth/v1/recover': () => [{}],
    'POST /auth/v1/logout': () => [null, 204],
    'POST /rest/v1/rpc/my_account': () => [[state.account]],
    'POST /rest/v1/rpc/is_username_available': () => {
      const { username } = (requests.at(-1)?.body ?? {}) as { username?: string }
      return [!state.takenUsernames.includes(username ?? '')]
    },
    'POST /rest/v1/rpc/my_brands': () => [state.brands],
    'POST /rest/v1/rpc/my_waiting_work': () => [state.waiting],
    'POST /rest/v1/rpc/record_error': () => [
      state.recordError.id,
      state.recordError.status,
    ],
    'POST /rest/v1/rpc/report_problem': () => [
      state.reportProblem.answer,
      state.reportProblem.status,
    ],
  }

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (state.offline) throw new TypeError('Failed to fetch')
    const { pathname: path } = new URL(String(input))
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : null
    requests.push({ method, path, body, headers: new Headers(init?.headers) })

    const answer = routes[`${method} ${path}`]
    if (!answer) throw new Error(`No answer for ${method} ${path}`)
    const [data, status = 200] = answer()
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
    VITE_SUPABASE_URL: url,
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
