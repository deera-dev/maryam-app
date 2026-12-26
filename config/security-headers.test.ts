import { expect, it } from 'vitest'
import { securityHeaders } from './security-headers'

const printerBridge =
  'wss://localhost:8181 wss://localhost:8282 wss://localhost:8383 wss://localhost:8484'

it('lets the app talk to its own database and the printers of this computer only', () => {
  const policy = securityHeaders('https://example.supabase.co/')[
    'Content-Security-Policy'
  ]
  expect(policy).toContain(
    `connect-src 'self' https://example.supabase.co ${printerBridge};`,
  )
  expect(policy).toContain("default-src 'self';")
})

it('keeps the policy valid without a database', () => {
  const policy = securityHeaders(undefined)['Content-Security-Policy']
  expect(policy).toContain(`connect-src 'self' ${printerBridge};`)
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

it('lets another copy bring its own fonts', () => {
  const extra = { 'font-src': 'https://fonts.example' }
  const policy = securityHeaders(undefined, extra)['Content-Security-Policy']
  expect(policy).toContain("font-src 'self' data: https://fonts.example;")
  expect(policy).toContain("style-src 'self' 'unsafe-inline';")
})
