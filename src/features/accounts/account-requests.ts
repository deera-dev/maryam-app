import { FunctionsHttpError } from '@supabase/supabase-js'
import type { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { StaffBrand } from '@/shared/current-staff'
import type { signInRules, signUpRules } from './form-rules'

const defaultIdleMinutes = 12 * 60

async function callFunction(client: AppClient, name: string, body: object) {
  const { data, error } = await client.functions.invoke(name, { body })
  if (error instanceof FunctionsHttpError) {
    const refusal = await error.context.json().catch(() => null)
    throw Object.assign(new Error(`${name} refused`), { code: refusal?.error })
  }
  if (error) throw error
  return data
}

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
