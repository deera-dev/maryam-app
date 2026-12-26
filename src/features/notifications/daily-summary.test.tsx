import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeDrafts } from '../../../tests/fake-drafts'
import { openNotices } from '../../../tests/fake-notifications'
import type { SummaryLine } from './summary-requests'

const lines: SummaryLine[] = [
  { part: 'sales', line: 'sales', quantity: 4, amount: 1_200_000 },
  { part: 'production', line: 'pieces_sewn', quantity: 120, amount: null },
  { part: 'cash', line: 'money_in', quantity: null, amount: 900_000 },
  { part: 'adjustments', line: 'wage_voids', quantity: 1, amount: 50_000 },
]
const answers = { 'POST /rest/v1/rpc/get_daily_summary': () => [lines] as [unknown] }

it('shows a day and leads to the lists behind it', async () => {
  const { lastBody } = openNotices('/daily-summary?day=2026-12-20', undefined, answers)
  const sales = await screen.findByRole('list', { name: 'Penjualan toko' })
  expect(sales).toHaveTextContent('Rp 1.200.000')
  expect(sales).toHaveTextContent('4 catatan')
  expect(within(sales).getByRole('link')).toHaveAttribute(
    'href',
    '/sales?dates=2026-12-20..2026-12-20',
  )
  expect(screen.getByRole('list', { name: 'Produksi' })).toHaveTextContent('120 pcs')
  expect(screen.getByRole('list', { name: 'Kas' })).toHaveTextContent('Rp 900.000')
  const wages = screen.getByRole('list', { name: 'Upah dan gaji' })
  expect(within(wages).getByRole('link')).toHaveAttribute(
    'href',
    '/pay-adjustments?status=voided',
  )
  expect(lastBody('get_daily_summary')).toMatchObject({ day: '2026-12-20' })
  expect(screen.queryByRole('list', { name: 'Pesanan' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Laporan penjualan' })).toHaveAttribute(
    'href',
    '/reports/sales?by=document&period=2026-12-20..2026-12-20',
  )
})

it('walks from day to day', async () => {
  const { user, lastBody } = openNotices('/daily-summary?day=2026-01-01')
  expect(await screen.findByText('Kamis, 1 Jan')).toBeVisible()
  expect(await screen.findByText('Tidak ada catatan.')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Hari sebelumnya' }))
  expect(await screen.findByText('Rabu, 31 Des')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Hari berikutnya' }))
  expect(await screen.findByText('Kamis, 1 Jan')).toBeVisible()
  expect(lastBody('get_daily_summary')).toMatchObject({ day: '2026-01-01' })
})

it('never shows a day that has not come', async () => {
  openNotices('/daily-summary?day=2999-01-01')
  await screen.findByRole('link', { name: 'Hari sebelumnya' })
  expect(screen.queryByRole('link', { name: 'Hari berikutnya' })).toBeNull()
})

it('is closed to staff who may not see it', async () => {
  const { server } = openNotices('/daily-summary', { roles: ['cashier'] })
  expect(
    await screen.findByText('Belum ada izin untuk ini. Minta ke admin atau owner.'),
  ).toBeVisible()
  expect(server.sent('/rest/v1/rpc/get_daily_summary')).toHaveLength(0)
})

it('hides the settings from finance and keeps them closed', async () => {
  openNotices('/daily-summary', { roles: ['finance'] }, answers)
  await screen.findByRole('list', { name: 'Kas' })
  expect(screen.queryByRole('link', { name: 'Atur ringkasan' })).toBeNull()
})

function openSettings(time: string | null) {
  const drafts = fakeDrafts()
  const opened = openNotices(
    '/settings/daily-summary',
    { roles: ['admin'] },
    {
      ...drafts.answers,
      'GET /rest/v1/brand_settings': () => [
        { daily_notification_time: time, daily_summary_parts: ['sales', 'cash'] },
      ],
      'POST /rest/v1/rpc/save_daily_summary': () => [null, 204],
    },
  )
  return opened
}

it('sets the time and the content', async () => {
  const { user, lastBody } = openSettings('20:00:00')
  expect(await screen.findByLabelText('Jam kirim')).toHaveValue('20:00')
  await user.selectOptions(screen.getByLabelText('Jam kirim'), '18.30')
  await user.click(screen.getByRole('checkbox', { name: 'Kas' }))
  await user.click(screen.getByRole('checkbox', { name: 'Produksi' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(lastBody('save_daily_summary')).toMatchObject({
      send_time: '18:30',
      parts: ['sales', 'production'],
    }),
  )
})

it('turns the summary off, but never leaves it empty', async () => {
  const { user, lastBody } = openSettings(null)
  expect(await screen.findByLabelText('Jam kirim')).toHaveValue('')
  await user.click(screen.getByRole('checkbox', { name: 'Kas' }))
  await user.click(screen.getByRole('checkbox', { name: 'Penjualan toko' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih minimal satu isi.')).toBeVisible()
  await user.click(screen.getByRole('checkbox', { name: 'Pesanan' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(lastBody('save_daily_summary')).toMatchObject({ parts: ['orders'] }),
  )
  expect(lastBody('save_daily_summary')).not.toHaveProperty('send_time')
})
