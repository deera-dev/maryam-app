import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openSewing } from '../../../tests/fake-sewing'
import { openApp } from '../../../tests/fake-supabase'
import { tableShown } from '../../../tests/table-shown'

const waiting = {
  id: 'waits',
  number: 'KJ-2612-0007',
  model_code: 'W-003-WLF',
  size_name: 'Jumbo',
  maker_code: '29',
  maker_name: 'Sari',
  handed_in_on: '2026-12-24',
  remaining: 9,
  is_in_repair: false,
}

function openScan() {
  const { server } = openSewing('/')
  const answer = ({ search }: { search: string }) => [search === 'zzz' ? [] : [waiting]]
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/list_cards_to_inspect': answer,
  })
  return server
}

it('searches a list inside a page and gives everything back', async () => {
  const server = openScan()
  const user = openApp('/sewing/scan')
  await screen.findByRole('list', { name: 'Menunggu diperiksa' })
  const [search] = screen.getAllByRole('searchbox', { name: /^Cari nomor kartu/ })
  if (!search) throw new Error('The queue has no search field')
  await user.type(search, 'zzz')
  expect(await screen.findByText('Tidak ada yang cocok')).toBeVisible()
  expect(search).toHaveFocus()
  expect(server.lastBody('list_cards_to_inspect')).toMatchObject({ search: 'zzz' })
  await user.click(screen.getByRole('button', { name: 'Hapus filter' }))
  expect(await screen.findByRole('list', { name: 'Menunggu diperiksa' })).toBeVisible()
  expect(search).toHaveValue('')
})

it('filters and sorts one of two lists on a page', async () => {
  const server = openScan()
  const user = openApp('/sewing/scan')
  await screen.findByRole('list', { name: 'Menunggu diperiksa' })
  await screen.findByRole('list', { name: 'Setoran hari ini' })
  await user.click(screen.getByRole('button', { name: 'Urutkan: Setor terlama' }))
  await user.click(await screen.findByRole('button', { name: 'Pcs terbanyak' }))
  await waitFor(() =>
    expect(server.lastBody('list_cards_to_inspect')).toMatchObject({ sort: 'quantity' }),
  )
  const [filter] = screen.getAllByRole('button', { name: 'Filter' })
  if (!filter) throw new Error('The queue has no filters')
  await user.click(filter)
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Sedang diperbaiki' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-24')
  await waitFor(() =>
    expect(server.lastBody('list_cards_to_inspect')).toMatchObject({
      only_in_repair: true,
      handed_in_from: '2026-12-01',
      handed_in_until: '2026-12-24',
    }),
  )
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await user.click(
    await screen.findByRole('button', { name: 'Hapus filter Sedang diperbaiki' }),
  )
  await waitFor(() =>
    expect(server.lastBody('list_cards_to_inspect')).not.toHaveProperty('only_in_repair'),
  )
  expect(server.lastBody('list_sewing_cards')).toMatchObject({ sort: 'last_handed_in' })
})

it('sorts a list inside a page from the heading of its table', async () => {
  const { server, user } = openSewing('/sewing/one')
  await screen.findByRole('list', { name: 'Kartu jahit' })
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const { rows } = await tableShown('Kartu jahit')
  expect(rows[0]?.name).toContain('KJ-2612-0001')
  const expectSort = (sort: string) =>
    waitFor(() =>
      expect(server.lastBody('list_sewing_cards')).toMatchObject({
        sort,
        only_product_model_id: 'one',
      }),
    )
  await user.click(screen.getByRole('button', { name: 'Urutkan: Terbaru' }))
  await user.click(await screen.findByRole('button', { name: 'Paling lama' }))
  await expectSort('oldest')
  await user.click(screen.getByRole('button', { name: 'Urutkan Tanggal diserahkan' }))
  expect(await screen.findByRole('button', { name: 'Urutkan: Terbaru' })).toBeVisible()
})
