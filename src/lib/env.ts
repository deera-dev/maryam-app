import { z } from 'zod'

const skemaEnv = z.object({
  VITE_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  VITE_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1)
    .refine((kunci) => !kunci.startsWith('sb_secret_')),
})

export type Env = z.infer<typeof skemaEnv>

export function bacaEnv(sumber: unknown): Env | null {
  const hasil = skemaEnv.safeParse(sumber)
  return hasil.success ? hasil.data : null
}
