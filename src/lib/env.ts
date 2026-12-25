import { z } from 'zod'

const publishableKey = z.string().startsWith('sb_publishable_')

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  VITE_SUPABASE_PUBLISHABLE_KEY: publishableKey,
})

export type Env = z.infer<typeof envSchema>

export function parseEnv(source: unknown): Env | null {
  const result = envSchema.safeParse(source)
  return result.success ? result.data : null
}

export function assertPublishableKey(key: string | undefined) {
  if (key && !publishableKey.safeParse(key).success) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY only accepts a sb_publishable_ key')
  }
}
