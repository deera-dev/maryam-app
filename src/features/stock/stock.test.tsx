import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openStock } from '../../../tests/fake-stock'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('lists every movement with a link to where it came from', async () => {
  const { server, user } = openStock('/stock/movements')
  const rows = await namesShown('Keluar masuk stok')
  expect(rows[0]).toBe(
    'W-002-WLFStok awal, Gudang barang jadi1 · Hitam: Midi 52 · Putih: Midi 3 · Jumbo 125 Des 2026 14.20 · Rina+9',
  )
  expect(rows[1]).toContain('Stok awal dibatalkan')
  expect(rows[1]).toContain('-9')
  expect(rows[2]).toContain('FN-2612-0001')
  expect(screen.getAllByRole('link', { name: /W-002-WLF/ })[0]).toHaveAttribute(
    'href',
    '/stock/openings/opening',
  )
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-25')
  await user.click(sheet.getByRole('checkbox', { name: 'Surat jalan' }))
  await waitFor(() =>
    expect(server.lastBody('list_stock_movements')).toMatchObject({
      moved_from: '2026-12-01',
      moved_until: '2026-12-25',
      only_sources: ['delivery_note'],
    }),
  )
})

it('keeps the stock away from who does not work with it', async () => {
  openStock('/stock/movements', 'cutting')
  expect(await screen.findByText(/Belum ada izin/)).toBeVisible()
})

const sortedLists = [
  ['/stock/movements', 'Keluar masuk stok', 'list_stock_movements'],
  ['/stock/openings', 'Stok awal', 'list_opening_stock'],
] as const

it.each(sortedLists)('sorts %s by pieces', async (path, name, request) => {
  const { server, user } = openStock(path)
  await screen.findByRole('list', { name })
  await user.click(screen.getByRole('button', { name: 'Urutkan: Terbaru' }))
  await user.click(await screen.findByRole('button', { name: 'Pcs terbanyak' }))
  await waitFor(() =>
    expect(server.lastBody(request)).toMatchObject({ sort: 'quantity' }),
  )
})
