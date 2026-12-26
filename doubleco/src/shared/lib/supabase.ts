import { createClient } from '@supabase/supabase-js'
import { env } from '@/shared/config/env'
import type { Database } from '../../../../src/lib/database.types'

export const supabase = createClient<Database>(
  env.VITE_SUPABASE_URL,
  env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: { persistSession: true, autoRefreshToken: true },
    global: { headers: { 'x-device': 'Doubleco (uji coba)' } },
  },
)
