import { FunctionsHttpError } from '@supabase/supabase-js'
import type { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import { brandFromAddress } from './brand'
import type { signInRules, signUpRules } from './form-rules'

const defaultIdleMinutes = 12 * 60
const emailLinkLastsSeconds = 60 * 60

export async function signIn(
  client: AppClient,
  credentials: z.infer<typeof signInRules>,
) {
  const { data, error } = await client.functions.invoke('sign-in', { body: credentials })
  if (error instanceof FunctionsHttpError) {
    const refusal = await error.context.json().catch(() => null)
    throw Object.assign(new Error('Sign-in refused'), { code: refusal?.error })
  }
  if (error) throw error
  const { error: sessionError } = await client.auth.setSession(data)
  if (sessionError) throw sessionError
}

export async function isUsernameAvailable(client: AppClient, username: string) {
  const { data, error } = await client.rpc('is_username_available', { username })
  if (error) throw error
  return data
}

export async function signUp(client: AppClient, request: z.infer<typeof signUpRules>) {
  const { error } = await client.auth.signUp({
    email: request.email,
    password: request.password,
    options: {
      data: { username: request.username, brand_subdomain: request.brandSubdomain },
      emailRedirectTo: window.location.origin,
    },
  })
  if (error) throw error
}

export async function sendPasswordLink(client: AppClient, email: string) {
  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/new-password`,
  })
  if (error) throw error
}

export async function changePassword(client: AppClient, password: string) {
  const { error } = await client.auth.updateUser({ password })
  if (error) throw error
}

async function loadBrandChoices(client: AppClient) {
  const { data, error } = await client
    .from('brand_settings')
    .select('session_timeout_minutes, primary_color, brands(subdomain)')
    .order('created_at')
    .order('brand_id')
  if (error) throw error
  const limits = data
    .map((brand) => brand.session_timeout_minutes)
    .filter((minutes) => minutes !== null)
  const address = brandFromAddress(window.location.hostname)
  const current = data.find(({ brands }) => brands?.subdomain === address) ?? data[0]
  return {
    idleMinutes: limits.length > 0 ? Math.min(...limits) : defaultIdleMinutes,
    brandColor: current?.primary_color ?? null,
  }
}

export async function loadAccount(client: AppClient) {
  const { data, error } = await client.rpc('my_account').maybeSingle()
  if (error) throw error
  if (!data) return null
  const ready = data.status === 'active' && !data.needs_second_factor
  return { ...data, choices: ready ? await loadBrandChoices(client) : null }
}

export async function loadPasswordStep(client: AppClient) {
  const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel()
  if (error) throw error
  const oldestLink = Date.now() / 1000 - emailLinkLastsSeconds
  const openedFromEmail = data.currentAuthenticationMethods.some(
    (entry) =>
      typeof entry === 'object' && entry.method === 'otp' && entry.timestamp > oldestLink,
  )
  if (!openedFromEmail) return 'refused'
  return data.nextLevel === 'aal2' && data.currentLevel !== 'aal2' ? 'code' : 'password'
}

export async function findCodeAppFactor(client: AppClient) {
  const { data, error } = await client.auth.mfa.listFactors()
  if (error) throw error
  return data.totp[0]?.id ?? null
}

export async function startCodeApp(client: AppClient) {
  const { data: existing, error: listError } = await client.auth.mfa.listFactors()
  if (listError) throw listError
  for (const factor of existing.all.filter(({ status }) => status === 'unverified')) {
    const { error } = await client.auth.mfa.unenroll({ factorId: factor.id })
    if (error) throw error
  }
  const { data, error } = await client.auth.mfa.enroll({
    factorType: 'totp',
    issuer: 'Maryam Premium',
  })
  if (error) throw error
  return { factorId: data.id, ...data.totp }
}

export async function sendCode(client: AppClient, factorId: string, code: string) {
  const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code })
  if (error) throw error
}
