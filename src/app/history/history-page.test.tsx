import { screen, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openHistory, savedEntry, savedOnce } from '../../../tests/fake-history'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const list = () => screen.findByRole('list', { name: 'Riwayat' })

it('tells who changed what, when, why and with whose permission', async () => {
  const { user } = openHistory([
    savedOnce({
      reason: 'Ganti nomor',
      permission_granted_by: 'Om Contoh',
      permission_granted_at: '2026-12-03T03:00:00Z',
    }),
  ])
  const row = (await within(await list()).findAllByRole('listitem'))[0]
  expect(row).toHaveTextContent('Supplier Toko Kain')
  expect(row).toHaveTextContent('Nomor HP: 0811 → 0822')
  expect(row).toHaveTextContent('Alasan: Ganti nomor')
  expect(row).toHaveTextContent(
    'Rina Contoh, 26 Des 2026 14.20 · Izin dari Om Contoh, diberikan 3 Des 2026 · Android, Chrome',
  )
  await user.click(screen.getByRole('link', { name: 'Supplier Toko Kain' }))
  expect(user.history.location.pathname).toBe('/suppliers/supplier')
})

it('says it was the app itself, and leaves out what it cannot tell', async () => {
  openHistory([savedOnce({ staff_name: null, device: 'Unknown, Unknown' })])
  const row = (await within(await list()).findAllByRole('listitem'))[0]
  expect(row).toHaveTextContent(/Aplikasi, 26 Des 2026 14.20$/)
})

it('sorts in the database', async () => {
  const { server, user } = openHistory([savedOnce()])
  await list()
  await user.click(screen.getByRole('button', { name: 'Urutkan: Terbaru' }))
  await user.click(await screen.findByRole('button', { name: 'Terlama' }))
  await expect
    .poll(() => server.sent('/rest/v1/rpc/list_history').at(-1)?.body)
    .toMatchObject({ sort: 'oldest' })
})

it('searches and filters in the database', async () => {
  const { server, user } = openHistory([savedOnce()])
  await list()
  await user.type(screen.getByRole('searchbox'), 'W-001')
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog'))
  await expect
    .poll(() => server.sent('/rest/v1/rpc/list_history').at(-1)?.body)
    .toMatchObject({ search: 'W-001' })
  expect(screen.getByRole('dialog')).toBeVisible()
  await user.click(
    within(sheet.getByRole('group', { name: 'Siapa' })).getByText('Aplikasi'),
  )
  await user.click(sheet.getByText('Dibatalkan'))
  await user.click(sheet.getByText('Kasir'))
  await user.click(
    within(sheet.getByRole('group', { name: 'Izin dari' })).getByText('Om Contoh'),
  )
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await expect
    .poll(() => server.sent('/rest/v1/rpc/list_history').at(-1)?.body)
    .toMatchObject({
      search: 'W-001',
      only_staff: ['00000000-0000-0000-0000-000000000000'],
      only_actions: ['void'],
      only_parts: ['sales'],
      only_givers: ['om'],
    })
})

it('opens a long save in parts', async () => {
  const entries = Array.from({ length: 5 }, (_, place) =>
    savedEntry({
      id: place + 1,
      entry_order: place + 1,
      before_data: { address: `Blok ${place}` },
      after_data: { address: `Los ${place}` },
    }),
  )
  const { user } = openHistory(
    [savedOnce({ entries: entries.slice(0, 4), entry_count: 5 })],
    entries,
  )
  const row = within(
    (await within(await list()).findAllByRole('listitem'))[0] as HTMLElement,
  )
  expect(row.queryByText('Alamat: Blok 3 → Los 3')).toBeNull()
  await user.click(row.getByRole('button', { name: 'Lihat semua, 5 catatan' }))
  expect(await row.findByText('Alamat: Blok 3 → Los 3')).toBeVisible()
  expect(await row.findByText(/Alamat: Blok 4 → Los 4/)).toBeVisible()
  await user.click(row.getByRole('button', { name: 'Lihat lebih sedikit' }))
  expect(row.queryByText('Alamat: Blok 3 → Los 3')).toBeNull()
})

it('shows the same saves as a table', async () => {
  const { user } = openHistory([savedOnce({ reason: 'Ganti nomor' })])
  await list()
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const row = (await screen.findAllByRole('row'))[1]
  expect(row).toHaveTextContent('Supplier Toko Kain')
  expect(row).toHaveTextContent('Nomor HP: 0811 → 0822')
  expect(row).toHaveTextContent('Rina Contoh')
})

it('is only for owners', async () => {
  const { server } = openHistory([savedOnce()], [], false)
  expect(await screen.findByText(/Belum ada izin|Bagian ini/)).toBeVisible()
  expect(server.sent('/rest/v1/rpc/list_history')).toEqual([])
})
