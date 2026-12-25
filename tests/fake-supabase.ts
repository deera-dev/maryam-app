import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createElement } from 'react'
import { vi } from 'vitest'
import { App } from '@/app/app'
import { createAppClient } from '@/lib/supabase'

const url = 'http://supabase.test'
const userId = '00000000-0000-4000-8000-000000000001'

type Factor = { id: string; factor_type: 'totp'; status: 'verified' | 'unverified' }

const defaults = {
  account: {
    username: 'rina',
    full_name: null as string | null,
    status: 'active' as 'active' | 'pending' | 'closed',
    needs_second_factor: false,
  },
  factors: [] as Factor[],
  assurance: 'aal1',
  openedFromEmailMinutesAgo: null as number | null,
  idleMinutes: null as number | null,
  brandColor: null as string | null,
  takenUsernames: [] as string[],
  signIn: { status: 200, error: '' },
  verify: { status: 200, code: '' },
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
    factors: state.factors,
  })
  const session = () => {
    const expires = Math.floor(Date.now() / 1000) + 3600
    const minutes = state.openedFromEmailMinutesAgo
    const opened = Math.floor(Date.now() / 1000) - (minutes ?? 0) * 60
    const amr = [{ method: minutes === null ? 'password' : 'otp', timestamp: opened }]
    const claims = { sub: userId, exp: expires, aal: state.assurance, amr }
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
    'POST /auth/v1/factors': () => [
      {
        id: 'new-factor',
        type: 'totp',
        totp: { qr_code: '<svg/>', secret: 'KEY234', uri: 'otpauth://totp/x' },
      },
    ],
    'POST /rest/v1/rpc/my_account': () => [[state.account]],
    'POST /rest/v1/rpc/is_username_available': () => {
      const { username } = (requests.at(-1)?.body ?? {}) as { username?: string }
      return [!state.takenUsernames.includes(username ?? '')]
    },
    'GET /rest/v1/brand_settings': () => [
      [
        {
          session_timeout_minutes: state.idleMinutes,
          primary_color: state.brandColor,
          brands: { subdomain: 'contoh-satu' },
        },
      ],
    ],
  }

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (state.offline) throw new TypeError('Failed to fetch')
    const { pathname: path } = new URL(String(input))
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : null
    requests.push({ method, path, body, headers: new Headers(init?.headers) })

    if (method === 'DELETE' && path.startsWith('/auth/v1/factors/')) {
      state.factors = state.factors.filter(({ id }) => !path.endsWith(id))
      return Response.json({ id: path.split('/').at(-1) })
    }
    if (path.endsWith('/challenge'))
      return Response.json({ id: 'challenge', type: 'totp' })
    if (path.endsWith('/verify')) {
      if (state.verify.status !== 200) {
        return Response.json(
          { code: state.verify.code, message: 'refused' },
          {
            status: state.verify.status,
            headers: { 'x-supabase-api-version': '2024-01-01' },
          },
        )
      }
      state.assurance = 'aal2'
      state.account.needs_second_factor = false
      return Response.json(session())
    }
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
