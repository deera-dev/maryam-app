import type { TestProject } from 'vitest/node'
import { readLocalSupabase } from '../local-supabase'
import { runSql } from '../run-sql'

declare module 'vitest' {
  export interface ProvidedContext {
    apiUrl: string
    publishableKey: string
    secretKey: string
  }
}

export default function setup(project: TestProject) {
  runSql('delete from private.sign_up_attempts')
  const local = readLocalSupabase()
  project.provide('apiUrl', local.API_URL)
  project.provide('publishableKey', local.PUBLISHABLE_KEY)
  project.provide('secretKey', local.SECRET_KEY)
}
