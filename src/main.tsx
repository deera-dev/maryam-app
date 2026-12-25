import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { config } from 'zod'
import { App } from '@/app/app'
import { parseEnv } from '@/lib/env'
import { createAppClient } from '@/lib/supabase'
import { applyDisplayChoice, matchBrowserBar } from '@/shared/display/display-choice'
import { watchInstall } from '@/shared/install/install-way'
import { applyRememberedBrandColor } from '@/shared/theme/use-brand-color'
import '@/app/styles.css'

config({ jitless: true })
applyRememberedBrandColor()
applyDisplayChoice()
watchInstall()
window
  .matchMedia('(prefers-color-scheme: dark)')
  .addEventListener('change', matchBrowserBar)

const env = parseEnv(import.meta.env)
const client = env ? createAppClient(env) : null
const container = document.getElementById('root')

if (container) {
  createRoot(container, { onCaughtError: (error) => reportError(error) }).render(
    <StrictMode>
      <App client={client} />
    </StrictMode>,
  )
}
