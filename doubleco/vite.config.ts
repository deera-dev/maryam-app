import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { resolveDeployEnv } from '../config/deploy-target.ts'
import { securityHeadersPlugin } from '../config/security-headers.ts'
import { assertPublishableKey } from '../src/lib/env.ts'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig(({ mode }) => {
  if (process.env.WORKERS_CI && process.env.WORKERS_CI_BRANCH !== 'dev') {
    throw new Error('The trial copy of Doubleco only runs on the dev database')
  }
  Object.assign(process.env, resolveDeployEnv(process.env))
  const env = loadEnv(mode, here('..'))
  assertPublishableKey(env.VITE_SUPABASE_PUBLISHABLE_KEY)
  return {
    root: here('.'),
    envDir: here('..'),
    plugins: [
      react(),
      tailwindcss(),
      securityHeadersPlugin(env.VITE_SUPABASE_URL, {
        'style-src': 'https://fonts.googleapis.com',
        'font-src': 'https://fonts.gstatic.com',
      }),
    ],
    resolve: { alias: { '@': here('./src') } },
    server: { port: 5183 },
    preview: { port: 4183 },
    build: { outDir: here('./dist'), emptyOutDir: true },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: [here('../tests/setup.ts')],
      env: {
        VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
      },
    },
  }
})
