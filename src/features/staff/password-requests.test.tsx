import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { fakeStaffScreen, sampleStaff } from '../../../tests/fake-staff'
import { openApp } from '../../../tests/fake-supabase'
import type { PasswordRequest } from './password-request-list'

const path = '/staff/password-requests'
const list = '/rest/v1/rpc/list_password_requests'

function sampleRequest(changes: Partial<PasswordRequest> = {}): PasswordRequest {
  return {
    id: '50000000-0000-4000-8000-000000000001',
    staff_id: sampleStaff().id,
    username: 'budi',
    full_name: null,
    status: 'waiting',
    created_at: '2026-12-24T20:00:00Z',
    ...changes,
  }
}

function openRequests(requests = [sampleRequest()], isOwner = true) {
  const server = fakeStaffScreen([sampleStaff()], [], isOwner)
  const refusal = { code: '' }
  const answer = (status: PasswordRequest['status']) => {
    return ({ request_id }: { request_id: string }): [unknown, number?] => {
      if (refusal.code) return [{ code: refusal.code, message: 'refused' }, 400]
      const found = requests.find(({ id }) => id === request_id)
      if (found) found.status = status
      return [request_id]
    }
  }
  Object.assign(server.state.answers, {
    [`POST ${list}`]: ({ only_statuses }: { only_statuses: string[] }) => [
      requests.filter(({ status }) =>
        only_statuses.length > 0 ? only_statuses.includes(status) : status === 'waiting',
      ),
    ],
    'POST /rest/v1/rpc/approve_password_request': answer('approved'),
    'POST /rest/v1/rpc/reject_password_request': answer('rejected'),
  })
  return { ...server, refusal, user: openApp(path) }
}

async function openSheet(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: /budi/ }))
  return within(await screen.findByRole('dialog', { name: 'Permintaan kata sandi' }))
}

it('approves with the code the person reads out, and can take it back', async () => {
  const { user, refusal, lastBody } = openRequests()
  const sheet = await openSheet(user)
  expect(sheet.getByText(/Hubungi budi langsung/)).toBeVisible()
  await user.type(sheet.getByLabelText('Kode dari orangnya'), '48')
  await user.click(sheet.getByRole('button', { name: 'Setujui' }))
  await waitFor(() => expect(sheet.getByLabelText('Kode dari orangnya')).toBeInvalid())
  expect(lastBody('approve_password_request')).toBeUndefined()

  refusal.code = 'PW001'
  await user.type(sheet.getByLabelText('Kode dari orangnya'), '21')
  await user.click(sheet.getByRole('button', { name: 'Setujui' }))
  expect(await sheet.findByRole('alert')).toHaveTextContent('Kodenya tidak cocok')

  refusal.code = ''
  await user.click(sheet.getByRole('button', { name: 'Setujui' }))
  expect(await screen.findByText('Disetujui')).toBeVisible()
  expect(lastBody('approve_password_request')).toEqual({
    request_id: sampleRequest().id,
    code: '4821',
  })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(await screen.findByText('Tidak ada yang menunggu disetujui.')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  await waitFor(() =>
    expect(lastBody('reject_password_request')).toEqual({
      request_id: sampleRequest().id,
    }),
  )
})

it('says so when someone else already answered, also when an undo comes too late', async () => {
  const { user, refusal } = openRequests()
  const sheet = await openSheet(user)
  await user.type(sheet.getByLabelText('Kode dari orangnya'), '4821')
  refusal.code = 'PW002'
  await user.click(sheet.getByRole('button', { name: 'Setujui' }))
  expect(await screen.findByText(/sudah dijawab/)).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(user.history.location.state.overlay).toBeUndefined()

  refusal.code = ''
  const again = await openSheet(user)
  await user.type(again.getByLabelText('Kode dari orangnya'), '4821')
  await user.click(again.getByRole('button', { name: 'Setujui' }))
  refusal.code = 'PW002'
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText(/sudah dijawab/)).toBeInTheDocument()
})

it('can take back an approval that is not used yet', async () => {
  const { user, lastBody } = openRequests([sampleRequest({ status: 'approved' })])
  await user.click(await screen.findByRole('button', { name: 'Filter' }))
  await user.click(await screen.findByRole('checkbox', { name: 'Disetujui' }))
  await user.click(screen.getByRole('button', { name: 'Tampilkan' }))
  const sheet = await openSheet(user)
  await user.click(sheet.getByRole('button', { name: 'Batalkan persetujuan' }))
  expect(await screen.findByText('Persetujuan dibatalkan')).toBeInTheDocument()
  expect(lastBody('reject_password_request')).toEqual({ request_id: sampleRequest().id })
})

it('rejects a request', async () => {
  const { user } = openRequests()
  const sheet = await openSheet(user)
  await user.click(sheet.getByRole('button', { name: 'Tolak' }))
  expect(await screen.findByText('Ditolak')).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

it('keeps answered requests behind the filter, and leads to the staff member', async () => {
  const { user } = openRequests([sampleRequest({ status: 'used' })])
  expect(await screen.findByText('Tidak ada yang menunggu disetujui.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  await user.click(await screen.findByRole('checkbox', { name: 'Sudah diganti' }))
  await user.click(screen.getByRole('button', { name: 'Tampilkan' }))
  await user.click(await screen.findByRole('link', { name: /budi/ }))
  expect(await screen.findByRole('heading', { name: 'budi' })).toBeVisible()
})

it('is only for owners', async () => {
  const { sent } = openRequests([], false)
  expect(await screen.findByText(/Belum ada izin/)).toBeVisible()
  expect(sent(list)).toEqual([])
  const menu = screen.getByRole('navigation', { name: 'Menu samping' })
  expect(within(menu).queryByRole('link', { name: 'Lupa kata sandi' })).toBeNull()
})

it('is reached from the waiting list on the home page', async () => {
  const server = openRequests()
  server.state.waiting = [{ kind: 'password_request', amount: 1 }]
  server.user.history.push('/')
  await server.user.click(
    await screen.findByRole('link', { name: '1 orang lupa kata sandi' }),
  )
  expect(await screen.findByRole('heading', { name: 'Lupa kata sandi' })).toBeVisible()
})

it('tells the story in the history of the staff member', async () => {
  const entry = {
    id: 1,
    source_table: 'password_requests',
    action: 'create',
    before_data: null,
    after_data: { status: 'waiting', expires_at: '2026-12-25T20:00:00Z' },
    hidden_columns: [],
    names: {},
    staff_name: null,
    occurred_at: '2026-12-24T20:00:00Z',
    reason: null,
    permission_granted_by: null,
  }
  const approved = {
    ...entry,
    id: 2,
    action: 'update',
    before_data: { status: 'waiting', expires_at: 'a' },
    after_data: { status: 'approved', expires_at: 'b' },
    staff_name: 'owner',
    occurred_at: '2026-12-24T20:05:00Z',
  }
  fakeStaffScreen([sampleStaff()], [approved, entry], true)
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(
    await screen.findByText('Permintaan kata sandi baru: Menunggu → Disetujui'),
  ).toBeVisible()
  expect(screen.getByText('Minta kata sandi baru: Menunggu')).toBeVisible()
  expect(screen.queryByText('Data lain diubah')).not.toBeInTheDocument()
})
