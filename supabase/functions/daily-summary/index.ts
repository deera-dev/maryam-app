import { createAdminClient } from '@supabase/server/core'
import { sendEmail } from './send-email.ts'
import { summarySchema, writeSummaryEmail } from './summary-email.ts'

declare const Deno: { env: { get(name: string): string | undefined } }

function readEmailSettings() {
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('SUMMARY_FROM')
  const to = Deno.env.get('SUMMARY_TO')
  return key && from && to ? { key, from, to } : null
}

async function handleDailySummary(request: Request) {
  const database = createAdminClient()
  const { data, error } = await database.rpc('begin_daily_summary', {
    summary_key: request.headers.get('x-summary-key') ?? '',
  })
  if (error?.code === '42501') return Response.json({ error: 'refused' }, { status: 401 })
  if (error) return Response.json({ error: 'unavailable' }, { status: 500 })

  const summary = summarySchema.parse(data)
  const email = writeSummaryEmail(summary)
  if (email) {
    const settings = readEmailSettings()
    if (!settings) return Response.json({ error: 'email_not_set_up' }, { status: 503 })
    try {
      await sendEmail(settings, email)
    } catch (problem) {
      await database.rpc('record_error', {
        message: String(problem),
        screen: 'daily-summary',
      })
      return Response.json({ error: 'email_refused' }, { status: 502 })
    }
  }

  await database.rpc('finish_daily_summary', { until: summary.until })
  return Response.json({ sent: !!email })
}

export default { fetch: handleDailySummary }
