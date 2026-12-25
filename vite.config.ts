import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { resolveDeployEnv } from './config/deploy-target.ts'
import { assertPublishableKey } from './src/lib/env.ts'

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
)

export default defineConfig(({ mode }) => {
  Object.assign(process.env, resolveDeployEnv(process.env))
  assertPublishableKey(loadEnv(mode, process.cwd()).VITE_SUPABASE_PUBLISHABLE_KEY)
  return {
    define: { __APP_VERSION__: JSON.stringify(version) },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}', 'config/**/*.test.ts'],
      setupFiles: ['./tests/setup.ts'],
      coverage: {
        include: ['src/**/*.{ts,tsx}', 'config/**/*.ts'],
        exclude: ['src/main.tsx', '**/*.test.{ts,tsx}'],
        thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  }
})
