import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { fakeDrafts } from '../../../tests/fake-drafts'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'
import type { ProblemReport } from './report-requests'

beforeEach(showCards)

const sent: ProblemReport = {
  id: 'sent',
  created_at: '2026-12-26T03:00:00Z',
  source: 'app',
  status: 'new',
  description: 'Tombol Simpan diam',
  reporter_name: 'Rina Contoh',
  recorded_by_name: 'Rina Contoh',
  screen: '/sales/new',
  app_version: '1.2.3',
  device: 'Android, Chrome',
  has_error: true,
}
const written: ProblemReport = {
  ...sent,
  id: 'written',
  source: 'whatsapp',
  status: 'done',
  description: 'Struk tidak keluar',
  reporter_name: null,
  recorded_by_name: 'Admin Contoh',
  screen: null,
  app_version: null,
  device: null,
  has_error: false,
}

function openReports(path: string, role: 'admin' | 'cashier' = 'admin') {
  const reports = [{ ...sent }, { ...written }]
  const server = fakeSupabase({
    brands: [sampleBrand({ roles: [role] })],
    answers: {
      ...fakeDrafts().answers,
      'POST /rest/v1/rpc/list_problem_reports': () => [reports],
      'POST /rest/v1/rpc/get_problem_report': ({ report_id }: { report_id: string }) => [
        reports.filter(({ id }) => id === report_id),
      ],
      'POST /rest/v1/rpc/set_problem_report_status': ({
        report_id,
        status,
      }: {
        report_id: string
        status: ProblemReport['status']
      }) => {
        for (const report of reports) if (report.id === report_id) report.status = status
        return [null, 204]
      },
      'POST /rest/v1/rpc/record_problem_report': () => ['new-report'],
      'POST /rest/v1/rpc/list_staff': () => [
        [{ id: 'budi', username: 'budi', full_name: 'Budi Contoh' }],
      ],
      'POST /rest/v1/rpc/get_staff': () => [
        [{ id: 'budi', username: 'budi', full_name: null }],
      ],
    },
  })
  server.keepSignedIn()
  const user = openApp(path)
  const lastBody = (name: string) => server.sent(`/rest/v1/rpc/${name}`).at(-1)?.body
  return { server, user, lastBody }
}

it('lists what came in and where it came from', async () => {
  const { user, lastBody } = openReports('/problem-reports?status=new')
  const list = await screen.findByRole('list', { name: 'Laporan masalah' })
  expect(list).toHaveTextContent('Tombol Simpan diam')
  expect(list).toHaveTextContent(/Rina Contoh · Aplikasi/)
  expect(list).toHaveTextContent(/WhatsApp/)
  expect(within(list).getByText('Selesai')).toBeVisible()
  expect(lastBody('list_problem_reports')).toMatchObject({ only_statuses: ['new'] })
  await user.click(within(list).getByRole('link', { name: /Tombol Simpan diam/ }))
  expect(
    await screen.findByRole('heading', { name: 'Laporan Rina Contoh' }),
  ).toBeVisible()
})

it('takes a report from new to done and back', async () => {
  const { user, lastBody } = openReports('/problem-reports/sent')
  expect(await screen.findByText('/sales/new')).toBeVisible()
  expect(screen.getByText('Ikut tercatat')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Mulai kerjakan' }))
  expect(await screen.findByText('Dikerjakan')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Mulai kerjakan' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Tandai selesai' }))
  expect(await screen.findByRole('button', { name: 'Buka lagi' })).toBeVisible()
  expect(lastBody('set_problem_report_status')).toEqual({
    report_id: 'sent',
    status: 'done',
  })
})

it('names the source when nobody is known', async () => {
  openReports('/problem-reports/written')
  expect(await screen.findByRole('heading', { name: 'Laporan WhatsApp' })).toBeVisible()
  expect(screen.getByText('Admin Contoh')).toBeVisible()
})

it('says so when a report is gone', async () => {
  openReports('/problem-reports/gone')
  expect(await screen.findByRole('link', { name: 'Laporan masalah' })).toBeVisible()
  expect(screen.queryByRole('tab')).toBeNull()
})

it('writes down a report from WhatsApp for someone', async () => {
  const { user, lastBody } = openReports('/problem-reports')
  await user.click(await screen.findByRole('link', { name: 'Catat laporan' }))
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi dulu bagian ini.')).toBeVisible()
  await user.type(screen.getByLabelText('Isi laporan'), 'Printer mati')
  await user.click(screen.getByLabelText('Pelapor'))
  await user.click(await screen.findByRole('button', { name: 'Budi Contoh' }))
  expect(await screen.findByText('budi')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('list', { name: 'Laporan masalah' })).toBeVisible()
  expect(lastBody('record_problem_report')).toMatchObject({
    source: 'whatsapp',
    description: 'Printer mati',
    reporter_id: 'budi',
  })
})

it('writes down a report without a reporter', async () => {
  const { user, lastBody } = openReports('/problem-reports/new')
  await user.click(await screen.findByLabelText('PJ harian'))
  await user.type(screen.getByLabelText('Isi laporan'), 'Listrik padam')
  await user.click(screen.getByLabelText('Pelapor'))
  await user.click(await screen.findByRole('button', { name: 'Budi Contoh' }))
  await user.click(await screen.findByRole('button', { name: 'Hapus pelapor' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(lastBody('record_problem_report')).toMatchObject({ source: 'daily_lead' }),
  )
  expect(lastBody('record_problem_report')).not.toHaveProperty('reporter_id')
})

it('shows other staff only how far their own reports are', async () => {
  const { user } = openReports('/account', 'cashier')
  await user.click(await screen.findByRole('link', { name: 'Laporan yang dikirim' }))
  const list = await screen.findByRole('list', { name: 'Laporan yang dikirim' })
  expect(screen.queryByRole('link', { name: 'Catat laporan' })).toBeNull()
  await user.click(within(list).getByRole('link', { name: /Tombol Simpan diam/ }))
  expect(await screen.findByText('/sales/new')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Tandai selesai' })).toBeNull()
})
