import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { notices, openNotices } from '../../../tests/fake-notifications'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { pageOf } from './notification-page-link'
import type { NotificationKind } from './notification-requests'
import { matchingKinds, writeCounts, writeSentence } from './notification-text'

const findList = () => screen.findByRole('list', { name: 'Notifikasi' })

it('counts what is unread on the bell and opens the list', async () => {
  const { user } = openNotices('/')
  await user.click(
    await screen.findByRole('link', { name: 'Notifikasi, 2 belum dibaca' }),
  )
  const list = await findList()
  expect(list).toHaveTextContent('Ringkasan Sabtu, 26 Des')
  expect(list).toHaveTextContent('4 nota toko, 1.200 pcs dipotong')
  expect(list).toHaveTextContent('Tambahan upah Penjahit Contoh, Rp 50.000')
  expect(list).toHaveTextContent('Nota upah Penjahit Contoh dibatalkan, Rp 300.000')
  expect(within(list).getAllByText('Belum dibaca')).toHaveLength(2)
})

it('shows no count when everything is read', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('link', { name: 'Notifikasi' })).toBeVisible()
})

it('marks everything as read', async () => {
  const { user, lastBody } = openNotices('/notifications')
  await user.click(await screen.findByRole('button', { name: 'Tandai sudah dibaca' }))
  expect(await screen.findByRole('link', { name: 'Notifikasi' })).toBeVisible()
  expect(lastBody('read_notifications')).not.toHaveProperty('notification_id')
  expect(screen.queryByRole('button', { name: 'Tandai sudah dibaca' })).toBeNull()
})

it('searches the words of a notice as well as its names', async () => {
  const { user, lastBody } = openNotices('/notifications')
  await findList()
  await user.type(screen.getByRole('searchbox'), 'lembur')
  await waitFor(() =>
    expect(lastBody('list_notifications')).toMatchObject({
      search: 'lembur',
      matching_kinds: [],
    }),
  )
  await user.clear(screen.getByRole('searchbox'))
  await user.type(screen.getByRole('searchbox'), 'ringkasan')
  await waitFor(() =>
    expect(lastBody('list_notifications')).toMatchObject({
      matching_kinds: ['daily_summary'],
    }),
  )
})

it('opens what a notice is about and marks it as read', async () => {
  const { user, lastBody } = openNotices('/notifications')
  const list = await findList()
  await user.click(within(list).getByRole('link', { name: /Ringkasan Sabtu/ }))
  expect(
    await screen.findByRole('heading', { name: 'Ringkasan harian', level: 1 }),
  ).toBeVisible()
  expect(user.history.location.href).toBe('/daily-summary?day=2026-12-26')
  expect(lastBody('read_notifications')).toMatchObject({ notification_id: 'summary' })
  user.history.back()
  expect(await findList()).toBeVisible()
})

it('goes back to the list when the phone opened the notice', async () => {
  const { user } = openNotices('/notifications/summary')
  await waitFor(() =>
    expect(user.history.location.href).toBe('/daily-summary?day=2026-12-26'),
  )
  user.history.back()
  expect(await findList()).toBeVisible()
})

it.each(['plain', 'gone'])('shows the list for %s, which has no page', async (id) => {
  const { user } = openNotices(`/notifications/${id}`)
  expect(await findList()).toBeVisible()
  expect(user.history.location.pathname).toBe('/notifications')
})

it('offers another try when a notice cannot be opened', async () => {
  let isDown = true
  const { user } = openNotices('/notifications/summary', undefined, {
    'POST /rest/v1/rpc/get_notification': () =>
      isDown ? [{ message: 'down' }, 500] : [notices.slice(0, 1)],
  })
  const retry = await screen.findByRole(
    'button',
    { name: 'Coba lagi' },
    { timeout: 4000 },
  )
  isDown = false
  await user.click(retry)
  await waitFor(() => expect(user.history.location.pathname).toBe('/daily-summary'))
})

const pages: [NotificationKind, string | undefined][] = [
  ['daily_summary', '/daily-summary'],
  ['pay_adjustment_recorded', '/pay-adjustments'],
  ['pay_adjustment_voided', '/pay-adjustments'],
  ['salary_adjustment_recorded', '/salary-adjustments'],
  ['salary_adjustment_voided', '/salary-adjustments'],
  ['wage_payment_undone', '/payroll/slips/$slipId'],
  ['wage_payment_voided', '/payroll/slips/$slipId'],
  ['salary_payment_voided', '/salaries/slips/$slipId'],
  ['problem_report_done', undefined],
]

it.each(pages)('leads %s to its page', (kind, to) => {
  const target = { kind, source_id: 'a', person_name: 'Rina', summary_day: '2026-12-26' }
  expect(pageOf(target)?.to).toBe(to)
  expect(pageOf({ ...target, source_id: null, person_name: null })?.to).toBe(to)
})

it('writes a deduction as one', () => {
  const sentence = writeSentence({
    kind: 'salary_adjustment_voided',
    direction: 'deduction',
    person_name: 'Rina',
    amount: 1000,
    summary_day: null,
  })
  expect(sentence).toBe('Denda gaji Rina dibatalkan, Rp 1.000')
  expect(writeCounts({ money_in: 0 })).toBe('Ada uang masuk atau keluar')
  expect(matchingKinds(' gaji ')).toContain('salary_payment_voided')
})
