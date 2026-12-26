import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { journeyOf } from '../../../tests/fake-production'
import { openProducts } from '../../../tests/fake-products'

it('opens on the journey of a code, with the next step on top', async () => {
  openProducts('/products/first', 'admin')
  expect(await namesShown('Tahap')).toEqual([
    'Belum ada kartuRina, 20 Des 2026 14.2020 pcsBikin kartu jahit',
    'Di penjahitRina, 20 Des 2026 14.20Sudah lewat',
    'Belum diperiksaRina, 20 Des 2026 14.20Sudah lewat',
    'Di finishingRina, 20 Des 2026 14.2040 pcsSerahkan ke gudang',
    'Di gudangBelum sampai sini',
    'Di tokoBelum sampai sini',
  ])
  const heading = within(screen.getAllByRole('banner').at(-1) as HTMLElement)
  expect(heading.getByText('20 pcs belum ada kartu')).toBeVisible()
  expect(heading.getByRole('link', { name: 'Bikin kartu jahit' })).toHaveAttribute(
    'href',
    '/sewing/cards/new?models=first',
  )
  expect(screen.getByRole('link', { name: 'Serahkan ke gudang' })).toHaveAttribute(
    'href',
    '/finishing/batches/new?models=first',
  )
})

it('opens for sewing without prices, stock or costs', async () => {
  openProducts('/products/first', 'sewing')
  expect(await screen.findAllByRole('link', { name: 'Bikin kartu jahit' })).toHaveLength(
    2,
  )
  expect(
    screen.queryByRole('link', { name: 'Serahkan ke gudang' }),
  ).not.toBeInTheDocument()
  expect(screen.getByText('Berikutnya: Serahkan ke gudang')).toBeVisible()
  expect(screen.queryByText('Harga jual')).not.toBeInTheDocument()
  expect(screen.getAllByRole('tab').map(({ textContent }) => textContent)).toEqual([
    'Tahap',
    'Riwayat',
  ])
  expect(screen.getByRole('link', { name: 'Semua kode' })).toHaveAttribute(
    'href',
    '/production',
  )
})

it('shows finishing the stock but no prices', async () => {
  openProducts('/products/first', 'finishing')
  expect(await screen.findByRole('tab', { name: 'Stok' })).toBeVisible()
  expect(screen.queryByText('Harga jual')).not.toBeInTheDocument()
  expect(screen.queryByText('Rp 250.000')).not.toBeInTheDocument()
})

it('keeps the page of the cashier as it was', async () => {
  const { server } = openProducts('/products/first', 'cashier')
  expect(await screen.findByRole('tab', { name: 'Stok', selected: true })).toBeVisible()
  expect(screen.queryByRole('tab', { name: 'Tahap' })).not.toBeInTheDocument()
  expect(server.sent('/rest/v1/rpc/get_production_journey')).toHaveLength(0)
})

it('says so when a code is finished, also when its way was not recorded', async () => {
  const { server } = openProducts('/products/first', 'finance')
  server.state.answers['POST /rest/v1/rpc/get_production_journey'] = () => [
    journeyOf({}, ['in_store']),
  ]
  expect(
    await screen.findByText('Tidak ada barang yang sedang dikerjakan.'),
  ).toBeVisible()
  expect((await namesShown('Tahap'))[0]).toBe('Belum ada kartuTidak dicatat di sini')
})
