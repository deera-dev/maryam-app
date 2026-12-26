import { screen, waitFor, within } from '@testing-library/react'
import { act } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import { fakeStaffScreen, sampleStaff } from '../../../tests/fake-staff'
import { openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

const people = () => [
  sampleStaff({ id: 'newcomer', username: 'dewi', status: 'pending', roles: [] }),
  sampleStaff({ id: 'budi', username: 'budi', full_name: 'Budi Hartono' }),
  sampleStaff({ id: 'sari', username: 'sari', roles: ['finance', 'sewing'] }),
  sampleStaff({ id: 'old', username: 'tono', status: 'closed' }),
]

async function namesShown() {
  const list = await screen.findByRole('list', { name: 'Staf' })
  return within(list)
    .getAllByRole('link')
    .map((link) => link.textContent)
}

it('opens from the task on the home page and shows who is waiting', async () => {
  fakeStaffScreen(people())
  const user = openApp('/')
  await user.click(
    within(await screen.findByRole('navigation', { name: 'Tugas' })).getByRole('link', {
      name: 'Staf',
    }),
  )
  expect(await namesShown()).toEqual([
    'dewiDaftar 25 Des 2026Menunggu',
    'Budi HartonoKasir',
    'sariKeuangan, Jahit dan setor',
  ])
})

it('opens as a table with the roles and the day someone signed up', async () => {
  localStorage.clear()
  fakeStaffScreen(people())
  openApp('/staff')
  const { headings, rows } = await tableShown('Staf')
  expect(headings).toEqual(['Staf', 'Peran', 'Nama pengguna', 'Tanggal daftar'])
  expect(rows.slice(0, 2).map(({ cells }) => cells)).toEqual([
    ['', '', '25 Des 2026'],
    ['Kasir', 'budi', '25 Des 2026'],
  ])
  expect(rows[0]?.name).toContain('dewiMenungguTanggal daftar 25 Des 2026')
})

it('searches a moment after typing stops and keeps the words in the address', async () => {
  const server = fakeStaffScreen(people())
  const user = openApp('/staff')
  await namesShown()
  const before = server.sent('/rest/v1/rpc/list_staff').length
  await user.type(screen.getByRole('searchbox', { name: 'Cari nama staf' }), ' sar ')
  await waitFor(async () => expect(await namesShown()).toHaveLength(1))
  expect(server.sent('/rest/v1/rpc/list_staff')).toHaveLength(before + 1)
  expect(server.lastBody('list_staff')).toMatchObject({ search: 'sar' })
  expect(user.history.location.search).toBe('?q=sar')
})

it('filters, shows each filter as a label and removes them one by one', async () => {
  const server = fakeStaffScreen(people())
  const user = openApp('/staff')
  await namesShown()
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = await screen.findByRole('dialog', { name: 'Filter' })
  await user.click(within(sheet).getByRole('checkbox', { name: 'Kasir' }))
  await user.click(within(sheet).getByRole('checkbox', { name: 'Ditutup' }))
  await user.click(within(sheet).getByRole('checkbox', { name: 'Toko 1' }))
  await user.click(within(sheet).getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(await namesShown()).toEqual(['tonoKasirDitutup'])
  expect(server.lastBody('list_staff')).toMatchObject({
    only_roles: ['cashier'],
    only_statuses: ['closed'],
    only_location_ids: ['30000000-0000-4000-8000-000000000001'],
  })

  await user.click(screen.getByRole('button', { name: 'Hapus filter Ditutup' }))
  await waitFor(async () => expect(await namesShown()).toEqual(['Budi HartonoKasir']))
  await user.click(screen.getByRole('button', { name: 'Hapus filter' }))
  await waitFor(async () => expect(await namesShown()).toHaveLength(3))
})

it('remembers the filter and the sort for this person on this screen', async () => {
  localStorage.setItem(
    'maryam-list:rina:staff',
    JSON.stringify({ sort: 'newest', filters: { roles: ['cashier', 'gone'] } }),
  )
  localStorage.setItem('maryam-list:other:staff', JSON.stringify({ sort: 'oldest' }))
  const server = fakeStaffScreen(people())
  const user = openApp('/staff')
  expect(await namesShown()).toEqual(['Budi HartonoKasir'])
  expect(server.lastBody('list_staff')).toMatchObject({
    sort: 'newest',
    only_roles: ['cashier'],
  })

  await user.click(screen.getByRole('button', { name: 'Urutkan: Daftar terbaru' }))
  await user.click(await screen.findByRole('button', { name: 'Nama A-Z' }))
  await waitFor(() =>
    expect(server.lastBody('list_staff')).toMatchObject({ sort: 'name' }),
  )
  expect(localStorage.getItem('maryam-list:rina:staff')).toContain('"sort":"name"')
})

it('survives choices it cannot read', async () => {
  localStorage.setItem('maryam-list:rina:staff', '{broken')
  fakeStaffScreen(people())
  openApp('/staff')
  expect(await namesShown()).toHaveLength(3)
})

it('says when nothing matches and offers a way back', async () => {
  fakeStaffScreen(people())
  const user = openApp('/staff?q=nobody')
  expect(await screen.findByText('Tidak ada yang cocok')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus filter' }))
  expect(await namesShown()).toHaveLength(3)
  expect(screen.getByRole('searchbox')).toHaveValue('')
})

it('says how staff join when there is nobody yet', async () => {
  fakeStaffScreen([])
  openApp('/staff')
  expect(await screen.findByText(/Belum ada staf lain/)).toBeVisible()
})

it('loads the next rows at the end of the list', async () => {
  let reachEnd = () => {}
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        reachEnd = () => callback([{ isIntersecting: true }])
      }
      observe() {}
      disconnect() {}
    },
  )
  const crowd = Array.from({ length: 65 }, (_, index) =>
    sampleStaff({ id: `staff-${index}`, username: `staff${index}` }),
  )
  const server = fakeStaffScreen(crowd)
  const user = openApp('/staff')
  expect(await namesShown()).toHaveLength(30)
  act(() => reachEnd())
  await waitFor(async () => expect(await namesShown()).toHaveLength(60))
  expect(server.lastBody('list_staff')).toMatchObject({ after_id: 'staff-29' })
  await user.click(screen.getByRole('button', { name: 'Tampilkan lagi' }))
  await waitFor(async () => expect(await namesShown()).toHaveLength(65))
  expect(screen.queryByRole('button', { name: 'Tampilkan lagi' })).not.toBeInTheDocument()
})

it('tells people without the right role whom to ask', async () => {
  const server = fakeStaffScreen(people())
  server.state.answers['POST /rest/v1/rpc/list_staff'] = () => [
    { code: '42501', message: 'refused' },
    403,
  ]
  openApp('/staff')
  expect(
    await screen.findByRole(
      'heading',
      { name: 'Belum ada izin untuk ini. Minta ke admin atau owner.' },
      { timeout: 4000 },
    ),
  ).toBeVisible()
})
