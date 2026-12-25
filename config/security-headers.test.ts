import { expect, it } from 'vitest'
import { securityHeaders } from './security-headers'

it('lets the app talk to its own database and nothing else', () => {
  const policy = securityHeaders('https://example.supabase.co/')[
    'Content-Security-Policy'
  ]
  expect(policy).toContain("connect-src 'self' https://example.supabase.co;")
  expect(policy).toContain("default-src 'self';")
})

it('keeps the policy valid without a database', () => {
  const policy = securityHeaders(undefined)['Content-Security-Policy']
  expect(policy).toContain("connect-src 'self';")
})

it('refuses to be shown inside another site', () => {
  const headers = securityHeaders(undefined)
  expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'")
  expect(headers['X-Frame-Options']).toBe('DENY')
})

it('leaves the camera to the app, because sewing cards are scanned', () => {
  const policy = securityHeaders(undefined)['Permissions-Policy']
  expect(policy).toContain('camera=(self)')
  expect(policy).toContain('microphone=()')
})
