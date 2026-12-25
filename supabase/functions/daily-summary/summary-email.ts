import { z } from 'zod'

export const summarySchema = z.object({
  until: z.string(),
  new_reports: z.number(),
  errors: z.array(
    z.object({
      message: z.string(),
      screen: z.string(),
      app_version: z.string().nullable(),
      last_seen_at: z.string(),
      times: z.number(),
      is_new: z.boolean(),
    }),
  ),
})

export type Summary = z.infer<typeof summarySchema>
type SummaryError = Summary['errors'][number]

const mostListed = 20
const clock = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

function describe({ message, screen, times, last_seen_at, app_version }: SummaryError) {
  const version = app_version ? `, versi ${app_version}` : ''
  const lastSeen = clock.format(new Date(last_seen_at))
  return `- ${message}\n  Layar ${screen}, ${times} kali, terakhir ${lastSeen}${version}`
}

function listErrors(title: string, errors: SummaryError[]) {
  if (errors.length === 0) return []
  const hidden = errors.length - mostListed
  return [
    title,
    ...errors.slice(0, mostListed).map(describe),
    ...(hidden > 0 ? [`- dan ${hidden} lagi`] : []),
    '',
  ]
}

export function writeSummaryEmail({ errors, new_reports }: Summary) {
  if (errors.length === 0 && new_reports === 0) return null
  const fresh = errors.filter(({ is_new }) => is_new)
  const returning = errors.filter(({ is_new }) => !is_new)
  const counts = [
    fresh.length > 0 && `${fresh.length} error baru`,
    returning.length > 0 && `${returning.length} error masih terjadi`,
    new_reports > 0 && `${new_reports} laporan masalah`,
  ].filter(Boolean)

  return {
    subject: `Ringkasan aplikasi: ${counts.join(', ')}`,
    text: [
      ...listErrors('Error baru', fresh),
      ...listErrors('Error yang masih terjadi', returning),
      ...(new_reports > 0 ? [`Laporan masalah baru dari staf: ${new_reports}`, ''] : []),
      'Rinciannya ada di database, tabel error_logs dan problem_reports.',
    ].join('\n'),
  }
}
