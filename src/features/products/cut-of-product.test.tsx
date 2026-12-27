import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { sampleCosts } from '../../../tests/fake-costs'
import { namesShown } from '../../../tests/fake-masters'
import { openProducts } from '../../../tests/fake-products'

async function openTab(user: UserEvent, name: string) {
  await user.click(await screen.findByRole('tab', { name }))
}

it('shows a cut, and voids it with a reason', async () => {
  const { server, user } = openProducts('/products/first', 'cutting')
  expect(await screen.findByRole('heading', { name: 'W-002-WLF' })).toBeVisible()
  expect(screen.getByText('MJF 256 Wolfis · Periode 2026')).toBeVisible()
  await openTab(user, 'Potongan')
  expect(await namesShown('Hasil potong')).toEqual(['1 · Hitam10 pcsMidi 7 · Jumbo 3'])
  expect(await namesShown('Kain dipakai')).toEqual([
    'MJF 256 Wolfis · 1 Hitam14,5 yardBL-2612-0001-1',
  ])
  expect(screen.queryByRole('button', { name: 'Arsipkan' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Alat' })).not.toBeInTheDocument()
  expect(screen.queryByRole('tab', { name: 'Stok' })).not.toBeInTheDocument()
  expect(screen.queryByRole('tab', { name: 'HPP' })).not.toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Lihat kartu WO' })).toHaveAttribute(
    'href',
    '/cutting/orders/order',
  )
  expect(screen.getByRole('link', { name: 'Betulkan potongan' })).toHaveAttribute(
    'href',
    '/products/first/correct',
  )
  await user.click(screen.getByRole('button', { name: 'Batalkan potongan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan potongan' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah warna')
  await user.click(sheet.getByRole('button', { name: 'Batalkan potongan' }))
  expect(await screen.findByText(/Dibatalkan Rina.*Alasan: Salah warna/)).toBeVisible()
  expect(server.lastBody('void_cutting')).toEqual({
    product_model_id: 'first',
    reason: 'Salah warna',
  })
})

it('lets an admin archive a model, and shows prices to who may see them', async () => {
  const { user } = openProducts('/products/first', 'admin', 290_000)
  await openTab(user, 'Potongan')
  expect((await namesShown('Kain dipakai'))[0]).toContain('Rp 290.000')
  await user.click(screen.getByRole('button', { name: 'Arsipkan' }))
  expect(await screen.findByRole('button', { name: 'Pulihkan' })).toBeVisible()
  expect(screen.getAllByText('Diarsipkan')[0]).toBeVisible()
})

it('tells the history of a cut in short lines', async () => {
  const { user } = openProducts('/products/first')
  await openTab(user, 'Riwayat')
  expect(await screen.findByText('Hasil potong: 1 Hitam · Midi · 7 pcs')).toBeVisible()
  expect(screen.getByText('Kain dipakai: BL-2612-0001-1 · 14,5')).toBeVisible()
  expect(screen.getByText('Pemakaian alat dibatalkan')).toBeVisible()
})

it('shows the supplies of a cut with their purchase, and voids one', async () => {
  const { server, user } = openProducts('/products/first', 'admin')
  await openTab(user, 'Potongan')
  const [used] = await namesShown('Pemakaian alat')
  expect(used).toContain('Benang putih40 roll21 Des 2026 · Rina · Jahitan samping')
  expect(screen.getByRole('link', { name: 'BL-2612-0002 · 40 roll' })).toHaveAttribute(
    'href',
    '/purchases/bl-2',
  )
  const tab = within(screen.getByRole('tabpanel'))
  expect(tab.getByRole('link', { name: 'Catat pemakaian alat' })).toHaveAttribute(
    'href',
    '/supplies/use?model=first',
  )
  await user.click(screen.getByRole('button', { name: 'Batalkan pemakaian' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan pemakaian' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah jumlah')
  await user.click(sheet.getByRole('button', { name: 'Batalkan pemakaian' }))
  expect(await screen.findByText(/Belum ada alat yang dicatat/)).toBeVisible()
  expect(server.lastBody('void_supply_usage')).toEqual({
    supply_usage_id: 'usage',
    reason: 'Salah jumlah',
  })
})

it('adds up the cost of a cut for who may see it', async () => {
  const { user } = openProducts('/products/first', 'finance', 290_000)
  await openTab(user, 'HPP')
  expect(screen.getByText('Sementara')).toBeVisible()
  expect(screen.getByText(/^Dibagi 10 pcs hasil potong/)).toBeVisible()
  expect(screen.getByText(/Setrika Rp 20.000 · Lipat Rp 10.000$/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Buka Upah jahit' })).toHaveAttribute(
    'href',
    '/sewing/first',
  )
  expect(screen.queryByRole('link', { name: 'Isi HPP' })).not.toBeInTheDocument()
})

it('says how much of the cost comes from ruined pieces', async () => {
  const { server } = openProducts('/products/first?tab=cost', 'admin', 290_000)
  const reasons = [{ id: 'loose', name: 'Jahitan lepas', quantity: 2 }]
  const final = { status: 'final', passed: 8, rejected: 2, reject_reasons: reasons }
  server.state.answers['POST /rest/v1/rpc/get_product_costs'] = () => [
    [{ ...sampleCosts, ...final, cost_so_far: 117_200, reject_loss: 22_500 }],
  ]
  expect(await screen.findByText('Rp 117.200')).toBeVisible()
  expect(
    screen.getByText('Dibagi 10 pcs hasil potong. Semuanya sudah selesai.'),
  ).toBeVisible()
  expect(screen.getByText(/Rp 22.500 per pcs dari barang rusak/)).toBeVisible()
  expect(await namesShown('Barang rusak')).toEqual(['Jahitan lepas2 pcs'])
  expect(screen.getByText(/ditanggung/)).toBeVisible()
})

it('does not give a cost while a price is still missing', async () => {
  const { server } = openProducts('/products/first?tab=cost', 'admin', 290_000)
  server.state.answers['POST /rest/v1/rpc/get_product_costs'] = () => [
    [
      {
        ...sampleCosts,
        unit_cost: null,
        production_cost: null,
        cost_so_far: null,
        unpriced: 2,
        gaps: ['price'],
        store_costs: [],
      },
    ],
  ]
  expect((await screen.findAllByText('Belum lengkap'))[0]).toBeVisible()
  expect(screen.getByText(/^2 bahan atau alat yang dipakai belum ada/)).toBeVisible()
})

it('shows where every part of the cost comes from, up to the store', async () => {
  openProducts('/products/first?tab=cost', 'admin', 290_000)
  const costs = await screen.findByLabelText('HPP per pcs')
  const lines = [...costs.children].map(({ textContent }) =>
    textContent?.replace(/\u00a0/g, ' '),
  )
  expect(lines).toEqual([
    'Kain dan puringRp 29.000Rp 290.000 dibagi 10 pcs',
    'Alat dan aksesorisRp 48.000Rp 480.000 dibagi 10 pcs',
    'Upah potongRp 4.000Rp 40.000 dibagi 10 pcs · 2x gelaran',
    'Upah jahitRp 6.000Rp 60.000 dibagi 10 pcs',
    'FinishingRp 3.000Rp 30.000 dibagi 10 pcs · Setrika Rp 20.000 · Lipat Rp 10.000',
    'ListrikRp 1.200Biaya tetap, sama untuk semua kode',
    'GajiRp 3.500Biaya tetap, sama untuk semua kode',
    'HPP produksiRp 94.700',
    'Biaya Toko SatuRp 2.300Biaya tetap, sama untuk semua kode',
    'HPP masuk Toko SatuRp 97.000',
  ])
})

it('says what is missing, and opens the place to fill it in', async () => {
  const { server } = openProducts('/products/first?tab=cost', 'admin', 290_000)
  server.state.answers['POST /rest/v1/rpc/get_product_costs'] = () => [
    [
      {
        ...sampleCosts,
        fabric_cost: 0,
        supply_cost: 0,
        production_cost: null,
        cost_so_far: 17_700,
        gaps: ['fabric', 'supply', 'fixed_cost'],
        store_costs: [],
      },
    ],
  ]
  expect(await screen.findByText('HPP sejauh ini')).toBeVisible()
  expect(screen.getByText('Rp 17.700')).toBeVisible()
  expect(screen.getByText('Belum dicatat: Kain, Alat, Biaya tetap.')).toBeVisible()
  expect(screen.getAllByText('Belum dicatat')).toHaveLength(3)
  expect(screen.getByRole('link', { name: 'Isi Alat dan aksesoris' })).toHaveAttribute(
    'href',
    '/supplies/use?model=first',
  )
  expect(screen.queryByRole('link', { name: 'Isi Biaya tetap' })).not.toBeInTheDocument()
})
