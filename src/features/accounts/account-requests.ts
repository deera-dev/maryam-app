import type { z } from 'zod'
import { callFunction } from '@/lib/call-function'
import type { AppClient } from '@/lib/supabase'
import type { newLoginRules } from '@/shared/credential-rules'
import type { StaffBrand } from '@/shared/current-staff'
import { brandToJoin } from './brand'
import type { OwnPassword, signInRules } from './form-rules'

type SessionTokens = { access_token: string; refresh_token: string }

const defaultIdleMinutes = 12 * 60

async function takeSession(client: AppClient, tokens: SessionTokens) {
  const { error } = await client.auth.setSession(tokens)
  if (error) throw error
}

export async function signIn(
  client: AppClient,
  credentials: z.infer<typeof signInRules>,
) {
  await takeSession(client, await callFunction(client, 'sign-in', credentials))
}

export function signUp(client: AppClient, request: z.infer<typeof newLoginRules>) {
  return callFunction(client, 'sign-up', {
    username: request.username,
    password: request.password,
    brand_subdomain: brandToJoin(window.location.hostname),
  })
}

export async function changeOwnPassword(
  client: AppClient,
  { current, next }: OwnPassword,
) {
  const tokens = await callFunction(client, 'change-password', {
    current_password: current,
    password: next,
  })
  await takeSession(client, tokens)
}

async function loadBrands(client: AppClient): Promise<StaffBrand[]> {
  const { data, error } = await client.rpc('my_brands')
  if (error) throw error
  return data
}

export function idleMinutes(brands: StaffBrand[]) {
  const limits = brands
    .map((brand) => brand.session_timeout_minutes)
    .filter((minutes) => minutes !== null)
  return limits.length > 0 ? Math.min(...limits) : defaultIdleMinutes
}

export async function loadAccount(client: AppClient) {
  const { data, error } = await client.rpc('my_account').maybeSingle()
  if (error) throw error
  if (!data) return null
  const active = data.status === 'active' && !data.must_change_password
  return { ...data, brands: active ? await loadBrands(client) : null }
}
