import { FunctionsHttpError } from '@supabase/supabase-js'
import { Rejection, SignedOut, Unreachable } from '@/server/rejection'
import { supabase } from '@/shared/lib/supabase'

const codes: Record<string, string> = {
  invalid_request: 'INVALID_CREDENTIALS',
  invalid_credentials: 'INVALID_CREDENTIALS',
  too_many_attempts: 'TOO_MANY_ATTEMPTS',
}

export async function callFunction(name: string, body: object): Promise<unknown> {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (!error) return data
  if (!(error instanceof FunctionsHttpError)) throw new Unreachable(name)
  const refusal = await error.context.json().catch(() => null)
  const code = codes[refusal?.error]
  if (code) throw new Rejection(code)
  if (error.context.status === 401) throw new SignedOut(name)
  throw new Unreachable(name)
}
