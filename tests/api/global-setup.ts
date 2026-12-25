import type { TestProject } from 'vitest/node'
import { readLocalSupabase } from '../local-supabase'

declare module 'vitest' {
  export interface ProvidedContext {
    apiUrl: string
    publishableKey: string
    secretKey: string
  }
}

export default function setup(project: TestProject) {
  const local = readLocalSupabase()
  project.provide('apiUrl', local.API_URL)
  project.provide('publishableKey', local.PUBLISHABLE_KEY)
  project.provide('secretKey', local.SECRET_KEY)
}
