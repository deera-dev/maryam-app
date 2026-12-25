import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Aplikasi } from '@/app/aplikasi'
import { bacaEnv } from '@/lib/env'
import '@/app/gaya.css'

const akar = document.getElementById('root')

if (akar) {
  createRoot(akar).render(
    <StrictMode>
      <Aplikasi env={bacaEnv(import.meta.env)} />
    </StrictMode>,
  )
}
