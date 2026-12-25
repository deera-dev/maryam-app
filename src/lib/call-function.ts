import { FunctionsHttpError } from '@supabase/supabase-js'
import type { AppClient } from './supabase'

export async function callFunction(client: AppClient, name: string, body: object) {
  const { data, error } = await client.functions.invoke(name, { body })
  if (error instanceof FunctionsHttpError) {
    const refusal = await error.context.json().catch(() => null)
    throw Object.assign(new Error(`${name} refused`), { code: refusal?.error })
  }
  if (error) throw error
  return data
}
