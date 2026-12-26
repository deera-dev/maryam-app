import { z } from 'zod'

export const deliverySchema = z.object({
  id: z.string(),
  endpoint: z.string(),
  public_key: z.string(),
  auth_secret: z.string(),
  notification_id: z.string().nullable(),
  kind: z.string().nullable(),
  summary_day: z.string().nullable(),
  summary_counts: z.record(z.string(), z.number()).nullable(),
})

export type Delivery = z.infer<typeof deliverySchema>

const summaryDay = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

const summaryTexts: [lines: string[], text: string][] = [
  [['sales'], '{amount} nota toko'],
  [['sales_returns'], '{amount} retur'],
  [['sales_orders'], '{amount} pesanan baru'],
  [['pieces_cut'], '{amount} pcs dipotong'],
  [['pieces_sewn'], '{amount} pcs disetor penjahit'],
  [['pieces_finished'], '{amount} pcs selesai finishing'],
  [
    ['wage_additions', 'wage_deductions', 'salary_additions', 'salary_deductions'],
    '{amount} bonus atau denda',
  ],
  [['wage_voids', 'salary_voids'], '{amount} bonus atau denda dibatalkan'],
]

const amountFormat = new Intl.NumberFormat('id-ID')

function describeSummary(counts: Record<string, number>) {
  const parts = summaryTexts.flatMap(([lines, text]) => {
    const amount = lines.reduce((total, line) => total + (counts[line] ?? 0), 0)
    return amount > 0 ? [text.replace('{amount}', amountFormat.format(amount))] : []
  })
  return parts.length > 0 ? `${parts.join(', ')}.` : 'Ada uang masuk atau keluar.'
}

function writeText({ kind, summary_day, summary_counts }: Delivery) {
  if (kind === 'daily_summary' && summary_day) {
    return {
      title: `Ringkasan ${summaryDay.format(new Date(summary_day))}`,
      body: describeSummary(summary_counts ?? {}),
    }
  }
  if (kind === 'problem_report_done') {
    return { title: 'Laporanmu sudah selesai', body: 'Tekan untuk melihatnya.' }
  }
  return {
    title: 'Notifikasi sudah menyala',
    body: 'Kabar dari aplikasi akan masuk ke perangkat ini.',
  }
}

export function writePushMessage(delivery: Delivery) {
  const { notification_id } = delivery
  return {
    ...writeText(delivery),
    tag: notification_id ?? 'hello',
    path: notification_id ? `/notifications/${notification_id}` : '/notifications',
  }
}
