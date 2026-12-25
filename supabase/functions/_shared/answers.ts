import { createAdminClient } from '@supabase/server/core'

export function refuse(status: number, error: string) {
  return Response.json({ error }, { status })
}

export function clientAddress({ headers }: Request) {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return headers.get('cf-connecting-ip') || forwarded || 'unknown'
}

type Failure = { message: string; code?: string | undefined }

export async function giveUp(screen: string, { code, message }: Failure) {
  await createAdminClient().rpc('record_error', {
    message: `${code}: ${message}`,
    screen,
  })
  return refuse(500, 'unavailable')
}
