import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { recordError } from '@/shared/error-log/error-log'
import { fakeSupabase, openAccount, openApp } from '../../../tests/fake-supabase'

const path = '/rest/v1/rpc/report_problem'
const reportId = '40000000-0000-4000-8000-000000000001'

async function openReport(answer: [unknown, number?] = [reportId]) {
  const server = fakeSupabase({ answers: { [`POST ${path}`]: () => answer } })
  server.keepSignedIn()
  const user = openApp('/menu')
  await openAccount(user)
  await user.click(await screen.findByRole('button', { name: 'Laporkan masalah' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Laporkan masalah' }))
  const send = () => user.click(sheet.getByRole('button', { name: 'Kirim' }))
  return { server, user, sheet, send, field: sheet.getByLabelText('Apa yang terjadi?') }
}

it('sends the text with the last screen, the brand and the latest error', async () => {
  const { server, user, field, send } = await openReport()
  recordError(new Error('Broken button'))
  await user.type(field, 'Tombolnya diam')
  await send()
  expect(await screen.findByText('Laporan terkirim')).toBeVisible()
  expect(server.sent(path)[0]?.body).toEqual({
    brand_id: server.state.brands[0]?.id,
    description: 'Tombolnya diam',
    screen: '/menu',
    error_log_id: server.state.recordError.id,
  })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

it('asks for a text first', async () => {
  const { server, sheet, send } = await openReport()
  await send()
  expect(await sheet.findByText('Isi dulu bagian ini.')).toBeVisible()
  expect(server.sent(path)).toHaveLength(0)
})

it('keeps the text when sending fails', async () => {
  const { user, field, sheet, send } = await openReport([
    { code: 'XX000', message: 'boom' },
    500,
  ])
  await user.type(field, 'Tombolnya diam')
  await send()
  expect(await sheet.findByRole('alert')).toBeVisible()
  expect(field).toHaveValue('Tombolnya diam')
})
