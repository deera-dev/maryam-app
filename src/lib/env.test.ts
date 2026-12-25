import { describe, expect, it } from 'vitest'
import { assertPublishableKey, parseEnv } from './env'

const valid = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
}

describe('parseEnv', () => {
  it('returns complete settings', () => {
    expect(parseEnv({ ...valid, MODE: 'test' })).toEqual(valid)
  })

  it.each([
    ['an empty URL', { ...valid, VITE_SUPABASE_URL: '' }],
    ['a non-web URL', { ...valid, VITE_SUPABASE_URL: 'javascript:alert(1)' }],
    ['an empty key', { ...valid, VITE_SUPABASE_PUBLISHABLE_KEY: '' }],
    ['a secret key', { ...valid, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_example' }],
    ['a legacy key', { ...valid, VITE_SUPABASE_PUBLISHABLE_KEY: 'eyJexample' }],
    ['missing settings', {}],
  ])('rejects %s', (_name, source) => {
    expect(parseEnv(source)).toBeNull()
  })
})

describe('assertPublishableKey', () => {
  it.each(['sb_secret_example', 'eyJexample'])('stops the build for %s', (key) => {
    expect(() => assertPublishableKey(key)).toThrow('sb_publishable_')
  })

  it.each([undefined, '', 'sb_publishable_example'])('allows %s', (key) => {
    expect(() => assertPublishableKey(key)).not.toThrow()
  })
})
