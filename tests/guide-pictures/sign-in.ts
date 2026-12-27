import type { Page } from '@playwright/test'
import { readLocalSupabase } from '../local-supabase'
import { runSql } from '../run-sql'
import type { Person } from './shot'

const password = 'a-long-enough-password'

export function idOf(kind: string, name: string) {
  return runSql(`select id from guide.ids where kind = '${kind}' and name = '${name}'`)
}

export async function signIn(page: Page, who: Person, isFirstTime = false) {
  const { API_URL, PUBLISHABLE_KEY } = readLocalSupabase()
  const answer = await page.request.post(`${API_URL}/auth/v1/token?grant_type=password`, {
    headers: { apikey: PUBLISHABLE_KEY },
    data: { email: `${idOf('user', who)}@staff.invalid`, password },
  })
  await page.addInitScript(
    ([session, hints, read]) => {
      Object.defineProperty(Notification, 'permission', { get: () => 'default' })
      localStorage.setItem('sb-127-auth-token', session ?? '')
      localStorage.setItem(hints ?? '', read ?? '')
    },
    [
      await answer.text(),
      `maryam-hints-read:${who}`,
      isFirstTime ? '' : 'firstGuide,production,handIns,sale',
    ],
  )
}
