import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/app'
import { parseEnv } from '@/lib/env'
import '@/app/styles.css'

const container = document.getElementById('root')

if (container) {
  createRoot(container).render(
    <StrictMode>
      <App env={parseEnv(import.meta.env)} />
    </StrictMode>,
  )
}
