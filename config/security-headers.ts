import type { Plugin } from 'vite'

const printerBridge = [8181, 8282, 8383, 8484]
  .map((port) => `wss://localhost:${port}`)
  .join(' ')

type ExtraSources = { 'style-src'?: string; 'font-src'?: string }

export function securityHeaders(
  databaseUrl: string | undefined,
  extra: ExtraSources = {},
) {
  const database = databaseUrl ? new URL(databaseUrl).origin : ''
  const contentSecurityPolicy = {
    'default-src': "'self'",
    'style-src': `'self' 'unsafe-inline' ${extra['style-src'] ?? ''}`,
    'font-src': `'self' data: ${extra['font-src'] ?? ''}`,
    'img-src': `'self' data: blob: ${database}`,
    'connect-src': `'self' ${[database, printerBridge].filter(Boolean).join(' ')}`,
    'object-src': "'none'",
    'base-uri': "'none'",
    'form-action': "'self'",
    'frame-ancestors': "'none'",
  }
  return {
    'Content-Security-Policy': Object.entries(contentSecurityPolicy)
      .map(([directive, sources]) => `${directive} ${sources.trim()}`)
      .join('; '),
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=()',
  }
}

export function securityHeadersPlugin(
  databaseUrl: string | undefined,
  extra?: ExtraSources,
): Plugin {
  const headers = securityHeaders(databaseUrl, extra)
  return {
    name: 'security-headers',
    config: () => ({ preview: { headers } }),
    generateBundle() {
      const lines = Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: `/*\n${lines.join('\n')}\n`,
      })
    },
  }
}
