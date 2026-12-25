import { z } from 'zod'

const kunciPublik = z.string().startsWith('sb_publishable_')

const skemaEnv = z.object({
  VITE_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  VITE_SUPABASE_PUBLISHABLE_KEY: kunciPublik,
})

export type Env = z.infer<typeof skemaEnv>

export function bacaEnv(sumber: unknown): Env | null {
  const hasil = skemaEnv.safeParse(sumber)
  return hasil.success ? hasil.data : null
}

export function tolakKunciRahasia(kunci: string | undefined) {
  if (kunci && !kunciPublik.safeParse(kunci).success) {
    throw new Error(
      'VITE_SUPABASE_PUBLISHABLE_KEY hanya boleh diisi kunci sb_publishable_',
    )
  }
}
