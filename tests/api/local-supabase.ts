import { execFileSync } from 'node:child_process'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    apiUrl: string
    publishableKey: string
    secretKey: string
  }
}

export default function setup(project: TestProject) {
  const status = JSON.parse(
    execFileSync('supabase', ['status', '--output', 'json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }),
  )
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(status.API_URL)) {
    throw new Error('API tests only run against the local Supabase')
  }
  project.provide('apiUrl', status.API_URL)
  project.provide('publishableKey', status.PUBLISHABLE_KEY)
  project.provide('secretKey', status.SECRET_KEY)
}
