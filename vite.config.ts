import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { resolveDeployEnv } from './config/deploy-target.ts'
import { securityHeadersPlugin } from './config/security-headers.ts'
import { startRecoveryPlugin } from './config/start-recovery.ts'
import { assertPublishableKey } from './src/lib/env.ts'

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
)

const commit = process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7)
const appVersion = commit ? `${version}+${commit}` : version

export default defineConfig(({ mode }) => {
  Object.assign(process.env, resolveDeployEnv(process.env))
  const env = loadEnv(mode, process.cwd())
  assertPublishableKey(env.VITE_SUPABASE_PUBLISHABLE_KEY)
  return {
    define: { __APP_VERSION__: JSON.stringify(appVersion) },
    plugins: [
      react(),
      tailwindcss(),
      securityHeadersPlugin(env.VITE_SUPABASE_URL),
      startRecoveryPlugin(),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    test: {
      environment: 'jsdom',
      include: ['{src,config,supabase/functions}/**/*.test.{ts,tsx}'],
      setupFiles: ['./tests/setup.ts'],
      coverage: {
        include: ['src/**/*.{ts,tsx}', 'config/**/*.ts'],
        exclude: ['src/main.tsx', '**/*.test.{ts,tsx}'],
        thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  }
})
