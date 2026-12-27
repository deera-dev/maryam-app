import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const account = {
  kind: 'bank',
  provider: 'Bank Contoh',
  account_number: '1234567890',
  account_holder: 'Dodi Contoh',
}
const dodi = () => ({
  id: 'dodi',
  code: '29',
  name: 'Dodi',
  phone: null,
  note: null,
  does_sewing: true,
  does_finishing: false,
  makes_samples: true,
  archived_at: null as string | null,
  advance: 25_000,
  worker_payment_accounts: [account],
})

function open(path: string, role: StaffRole = 'sewing', worker = dodi()) {
  const server = fakeMasters('workers', [worker], { roles: [role] })
  server.state.answers['POST /rest/v1/rpc/find_similar_workers'] = () => [[]]
  return { server, user: openApp(path) }
}

const save = () => screen.getByRole('button', { name: 'Simpan' })

it('lists the workers, narrowed to a kind of work', async () => {
  const { server, user } = open('/')
  const [link] = await screen.findAllByRole('link', { name: 'Pekerja' })
  if (link) await user.click(link)
  expect(await namesShown('Pekerja')).toEqual([
    expect.stringMatching(/^DodiKode 29 · Jahit · SampelRp\s25.000sisa kasbon$/i),
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Finishing' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Ada kasbon' }))
  await waitFor(() =>
    expect(server.lastBody('list_workers')).toMatchObject({
      only_kinds: ['finishing'],
      only_with_advance: true,
      sort: 'code',
    }),
  )
})

it('adds a worker without an account', async () => {
  const { server, user } = open('/workers')
  await user.click(await screen.findByRole('link', { name: 'Tambah pekerja' }))
  await user.type(await screen.findByLabelText('Kode'), '30a')
  await user.type(screen.getByLabelText('Nama pekerja'), 'Sari')
  await user.click(screen.getByRole('checkbox', { name: 'Jahit' }))
  await user.click(save())
  expect(await screen.findByText('Pilih minimal satu pekerjaan.')).toBeVisible()
  await user.click(screen.getByRole('checkbox', { name: 'Finishing' }))
  await user.click(save())
  await waitFor(() => expect(user.history.location.pathname).toBe('/workers'))
  expect(server.lastBody('save_worker')).toMatchObject({
    code: '30A',
    name: 'Sari',
    does_sewing: false,
    does_finishing: true,
    makes_samples: false,
  })
  expect(server.lastBody('save_worker')).not.toHaveProperty('account_number')
})

it('asks for the whole account once a kind is chosen', async () => {
  const { server, user } = open('/workers/new')
  await user.type(await screen.findByLabelText('Kode'), '30')
  await user.type(screen.getByLabelText('Nama pekerja'), 'Sari')
  await user.selectOptions(screen.getByLabelText('Dibayar lewat'), 'Dompet digital')
  await user.type(screen.getByLabelText('Nomor rekening'), '12')
  await user.click(save())
  await waitFor(() =>
    expect(screen.getByLabelText('Nomor rekening')).toHaveAccessibleDescription(
      'Tulis nomor rekening yang lengkap.',
    ),
  )
  expect(screen.getByLabelText('Atas nama')).toHaveAccessibleDescription(
    'Isi dulu bagian ini.',
  )
  await user.type(screen.getByLabelText('Nama bank atau dompet'), 'DANA')
  await user.type(screen.getByLabelText('Nomor rekening'), '34 5678')
  await user.type(screen.getByLabelText('Atas nama'), 'Sari Contoh')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_worker')).toMatchObject({
      account_kind: 'e_wallet',
      provider: 'DANA',
      account_number: '1234 5678',
      account_holder: 'Sari Contoh',
    }),
  )
})

it('points out workers who look the same, without stopping anyone', async () => {
  const { server, user } = open('/workers/new')
  const similar = { id: 'dodi', worker_code: '29', worker_name: 'Dodi' }
  server.state.answers['POST /rest/v1/rpc/find_similar_workers'] = () => [
    [
      { ...similar, resemblance: 'name' },
      { ...similar, resemblance: 'account_number' },
    ],
  ]
  await user.type(await screen.findByLabelText('Nama pekerja'), 'Dodit')
  expect(await screen.findByText(/Namanya mirip Dodi, kode 29/)).toBeVisible()
  expect(screen.getByText(/sudah dipakai Dodi, kode 29/)).toBeVisible()
  expect(server.lastBody('find_similar_workers')).toMatchObject({ name: 'Dodit' })
  expect(save()).toBeEnabled()
})

it('says when the code is taken', async () => {
  const { server, user } = open('/workers/dodi')
  server.refuseWith([{ code: '23505', message: 'violates "workers_code_key"' }, 409])
  await user.type(await screen.findByLabelText('Kode'), '1')
  await user.click(save())
  await waitFor(() =>
    expect(screen.getByLabelText('Kode')).toHaveAccessibleDescription(
      /Kode ini sudah dipakai/,
    ),
  )
})

it('archives a worker', async () => {
  const { server, user } = open('/workers/dodi')
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_worker_archived')).toEqual({
      worker_id: 'dodi',
      archived: true,
    }),
  )
})

it('shows finance the account, but not the form', async () => {
  open('/workers/dodi', 'finance')
  expect(await screen.findByText('1234567890')).toBeVisible()
  expect(screen.getByText('Atas nama Dodi Contoh')).toBeVisible()
  expect(screen.queryByLabelText('Nama pekerja')).not.toBeInTheDocument()
})

it('tells finance when there is no account yet', async () => {
  open('/workers/dodi', 'finance', { ...dodi(), worker_payment_accounts: [] })
  expect(await screen.findByText('Belum ada rekening')).toBeVisible()
})

it('is closed to a cashier', async () => {
  open('/workers', 'cashier')
  expect(await screen.findByText(/Belum ada izin untuk ini/)).toBeVisible()
})
