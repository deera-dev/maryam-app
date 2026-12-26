import type { AppNotification } from '@/features/notifications/notification-requests'
import type { StaffBrand } from '@/shared/current-staff'
import { fakeSupabase, openApp, sampleBrand } from './fake-supabase'

const plain: AppNotification = {
  id: 'plain',
  kind: 'problem_report_done',
  created_at: '2026-12-26T13:00:00Z',
  is_read: true,
  source_id: 'source',
  person_name: null,
  recorded_by_name: null,
  direction: null,
  amount: null,
  document_number: null,
  note: null,
  summary_day: null,
  summary_counts: null,
}

export const notices: AppNotification[] = [
  {
    ...plain,
    id: 'summary',
    kind: 'daily_summary',
    is_read: false,
    summary_day: '2026-12-26',
    summary_counts: { sales: 4, pieces_cut: 1200 },
  },
  {
    ...plain,
    id: 'bonus',
    kind: 'pay_adjustment_recorded',
    is_read: false,
    person_name: 'Penjahit Contoh',
    recorded_by_name: 'Admin Contoh',
    direction: 'addition',
    amount: 50_000,
    note: 'Lembur',
  },
  {
    ...plain,
    id: 'slip',
    kind: 'wage_payment_voided',
    person_name: 'Penjahit Contoh',
    amount: 300_000,
    document_number: 'UPH-0001',
  },
  plain,
]

type Answers = Parameters<typeof fakeSupabase>[0]

export function openNotices(
  path: string,
  brand: Partial<StaffBrand> = { is_owner: true },
  answers: NonNullable<Answers>['answers'] = {},
) {
  const unread = notices.filter(({ is_read }) => !is_read).length
  const server = fakeSupabase({
    brands: [sampleBrand(brand)],
    unread,
    answers: {
      'POST /rest/v1/rpc/list_notifications': () => [notices],
      'POST /rest/v1/rpc/read_notifications': ({
        notification_id,
      }: {
        notification_id?: string
      }) => {
        server.state.unread = notification_id ? server.state.unread - 1 : 0
        return [null, 204]
      },
      'POST /rest/v1/rpc/get_notification': ({
        notification_id,
      }: {
        notification_id: string
      }) => [notices.filter(({ id }) => id === notification_id)],
      'POST /rest/v1/rpc/get_daily_summary': () => [[]],
      ...answers,
    },
  })
  server.keepSignedIn()
  const user = openApp(path)
  const lastBody = (name: string) => server.sent(`/rest/v1/rpc/${name}`).at(-1)?.body
  return { server, user, lastBody }
}
