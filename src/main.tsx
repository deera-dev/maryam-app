import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/app'
import { parseEnv } from '@/lib/env'
import { createAppClient } from '@/lib/supabase'
import { applyRememberedBrandColor } from '@/shared/theme/use-brand-color'
import '@/app/styles.css'

applyRememberedBrandColor()

const env = parseEnv(import.meta.env)
const client = env ? createAppClient(env) : null
const container = document.getElementById('root')

if (container) {
  createRoot(container).render(
    <StrictMode>
      <App client={client} />
    </StrictMode>,
  )
}
