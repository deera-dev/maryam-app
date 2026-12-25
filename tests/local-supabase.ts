import { execFileSync } from 'node:child_process'
import { z } from 'zod'

const statusSchema = z.object({
  API_URL: z.string().regex(/^http:\/\/(127\.0\.0\.1|localhost):\d+$/),
  PUBLISHABLE_KEY: z.string(),
  SECRET_KEY: z.string(),
  MAILPIT_URL: z.string(),
})

export function readLocalSupabase() {
  const output = execFileSync('pnpm', ['-s', 'supabase', 'status', '--output', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  return statusSchema.parse(JSON.parse(output))
}
