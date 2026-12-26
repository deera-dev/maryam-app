import { expect, it } from 'vitest'
import { type Delivery, writePushMessage } from './push-message'

const delivery: Delivery = {
  id: 'd1',
  endpoint: 'https://fcm.googleapis.com/fcm/send/one',
  public_key: 'p',
  auth_secret: 'a',
  notification_id: 'n1',
  kind: 'daily_summary',
  summary_day: '2026-12-26',
  summary_counts: {},
}

it('counts what happened that day', () => {
  const summary_counts = {
    sales: 12,
    sales_orders: 3,
    pieces_cut: 1240,
    wage_additions: 1,
    salary_deductions: 2,
    wage_voids: 1,
  }
  expect(writePushMessage({ ...delivery, summary_counts })).toEqual({
    title: 'Ringkasan Sabtu, 26 Des',
    body: '12 nota toko, 3 pesanan baru, 1.240 pcs dipotong, 3 bonus atau denda, 1 bonus atau denda dibatalkan.',
    tag: 'n1',
    path: '/notifications/n1',
  })
})

it('says that there was only money, without the amount', () => {
  expect(writePushMessage(delivery).body).toBe('Ada uang masuk atau keluar.')
})

it('tells the reporter without repeating the report', () => {
  const message = writePushMessage({
    ...delivery,
    kind: 'problem_report_done',
    summary_day: null,
    summary_counts: null,
  })
  expect(message).toMatchObject({
    title: 'Laporanmu sudah selesai',
    path: '/notifications/n1',
  })
})

it('greets a phone that was just turned on', () => {
  const message = writePushMessage({
    ...delivery,
    notification_id: null,
    kind: null,
    summary_day: null,
    summary_counts: null,
  })
  expect(message).toMatchObject({
    title: 'Notifikasi sudah menyala',
    tag: 'hello',
    path: '/notifications',
  })
})
