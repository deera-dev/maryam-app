import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openStock } from '../../../tests/fake-stock'

it('lists the stock with its complete sets, and narrows it down', async () => {
  const { server, user } = openStock('/')
  const [link] = await screen.findAllByRole('link', { name: 'Stok barang jadi' })
  if (link) await user.click(link)
  expect(await namesShown('Stok barang jadi')).toEqual([
    'W-002-WLFMJF 256 Wolfis · 3 seri lengkap9pcs',
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  for (const name of ['Toko 1', 'Midi', 'Putih', 'Habis']) {
    await user.click(await sheet.findByRole('checkbox', { name }))
  }
  await waitFor(() =>
    expect(server.lastBody('list_stock')).toMatchObject({
      only_location_ids: ['store'],
      only_size_ids: ['midi'],
      only_color_ids: ['white'],
      only_levels: ['used_up'],
    }),
  )
})

it('shows a model per location and size, with the color that is short', async () => {
  const { server, user } = openStock('/stock/models/first')
  expect(await screen.findByRole('heading', { name: 'W-002-WLF' })).toBeVisible()
  const place = within(await screen.findByRole('region', { name: 'Gudang barang jadi' }))
  expect(place.getByText('9 pcs · 3 seri lengkap')).toBeVisible()
  expect(await namesShown('Midi')).toEqual(['1 · Hitam5', '2 · PutihKurang3'])

  await user.click(screen.getByRole('tab', { name: 'Mutasi' }))
  const [came] = await namesShown('Keluar masuk stok')
  expect(came).toContain('Stok awal, Gudang barang jadi')
  expect(server.lastBody('list_stock_movements')).toMatchObject({
    only_product_model_id: 'first',
  })
})

it('says when a model is nowhere, or does not exist', async () => {
  const { server } = openStock('/stock/models/first')
  server.state.answers['POST /rest/v1/rpc/get_product_stock'] = () => [[]]
  expect(await screen.findByText('Data ini tidak ada')).toBeVisible()
})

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
  openStock('/stock', 'cutting')
  expect(await screen.findByText(/Belum ada izin/)).toBeVisible()
})
