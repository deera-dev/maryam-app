import type { z } from 'zod'
import { callFunction } from '@/lib/call-function'
import type { AppClient } from '@/lib/supabase'
import type { StaffBrand } from '@/shared/current-staff'
import type { ownPasswordRules, signInRules, signUpRules } from './form-rules'

type OwnPassword = z.infer<typeof ownPasswordRules>

const defaultIdleMinutes = 12 * 60

export async function signIn(
  client: AppClient,
  credentials: z.infer<typeof signInRules>,
) {
  const tokens = await callFunction(client, 'sign-in', credentials)
  const { error } = await client.auth.setSession(tokens)
  if (error) throw error
}

export function signUp(client: AppClient, request: z.infer<typeof signUpRules>) {
  return callFunction(client, 'sign-up', {
    username: request.username,
    password: request.password,
    brand_subdomain: request.brandSubdomain,
  })
}

export async function changeOwnPassword(client: AppClient, password: OwnPassword) {
  const { error } = await client.auth.updateUser({
    password: password.next,
    current_password: password.current,
  })
  if (error) throw error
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
  const active = data.status === 'active'
  return { ...data, brands: active ? await loadBrands(client) : null }
}
