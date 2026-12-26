import { parseEnv } from '../../../../src/lib/env'

function readEnv() {
  const env = parseEnv(import.meta.env)
  if (!env) throw new Error('The database address or its publishable key is missing')
  return env
}

export const env = readEnv()
