import { afterEach, expect, it, vi } from 'vitest'
import { sendEmail } from './send-email'
import { writeSummaryEmail } from './summary-email'

afterEach(() => vi.unstubAllGlobals())

const error = {
  message: 'Column is gone',
  screen: '/staff',
  app_version: '0.1.0+a1b2c3d',
  last_seen_at: '2026-12-25T07:20:00Z',
  times: 4,
  is_new: true,
}
const until = '2026-12-26T00:00:00Z'

it('stays quiet when nothing happened', () => {
  expect(writeSummaryEmail({ until, errors: [], new_reports: 0 })).toBeNull()
})

it('separates new errors from the ones that keep happening', () => {
  const email = writeSummaryEmail({
    until,
    errors: [error, { ...error, message: 'Old one', is_new: false, app_version: null }],
    new_reports: 2,
  })
  expect(email?.subject).toBe(
    'Ringkasan aplikasi: 1 error baru, 1 error masih terjadi, 2 laporan masalah',
  )
  expect(email?.text).toContain(
    'Error baru\n- Column is gone\n  Layar /staff, 4 kali, terakhir 25 Des 2026, 14.20, versi 0.1.0+a1b2c3d',
  )
  expect(email?.text).toContain('Error yang masih terjadi\n- Old one')
})

it('lists at most twenty errors', () => {
  const errors = Array.from({ length: 25 }, () => error)
  const email = writeSummaryEmail({ until, errors, new_reports: 0 })
  expect(email?.text.match(/Column is gone/g)).toHaveLength(20)
  expect(email?.text).toContain('- dan 5 lagi')
})

it('fails when the email service refuses', async () => {
  const send = vi.fn(async () => new Response(null, { status: 403 }))
  vi.stubGlobal('fetch', send)
  const settings = { key: 'key', from: 'app@example.test', to: 'someone@example.test' }
  await expect(sendEmail(settings, { subject: 'S', text: 'T' })).rejects.toThrow('403')
  expect(send).toHaveBeenCalledOnce()
})
