import { screen, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { modelId, openReport, placeId, reportRow } from '../../../tests/fake-report'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

const stockRows = async () =>
  within(
    (await screen.findAllByRole('list', { name: 'Laporan stok' })).at(-1) as HTMLElement,
  )

const earned = {
  quantity: 5,
  uncosted: 0,
  amount: 500_000,
  cost: 200_000,
  gross_profit: 300_000,
  shipping: 20_000,
  expenses: 50_000,
  net_profit: 270_000,
}
const profit = {
  month: [reportRow('2026-12', earned, { day: '2026-12-01' })],
  day: [reportRow('2026-12-24', earned, { day: '2026-12-24' })],
  model: [
    reportRow(
      modelId,
      { ...earned, uncosted: 5, margin: 60, unit_cost: null, net_profit: null },
      { name: 'W-001-WLF', tag: 'missing', record_id: modelId },
    ),
  ],
}

it('shows what is left after costs and expenses, down to one model', async () => {
  localStorage.clear()
  const { user } = openReport('/reports/profit', profit)
  const { headings, rows: months } = await tableShown('Laporan laba')
  expect(headings.at(-1)).toBe('Laba bersih (Rp)')
  expect(months).toEqual([
    {
      name: 'Desember\u00a02026',
      cells: ['500.000', '200.000', '300.000', '20.000', '50.000', '270.000'],
    },
  ])
  expect(screen.getByText(/^Biaya usaha diambil dari Uang masuk keluar/)).toBeVisible()
  expect(screen.getByRole('link', { name: /^Biaya usaha/ })).toHaveAttribute(
    'href',
    '/reports/cash?by=category&sort=expenses&period=this_month',
  )
  await user.click(screen.getByRole('link', { name: /^Desember/ }))
  await user.click(await screen.findByRole('link', { name: /^24/ }))
  expect(await screen.findByText('HPP belum lengkap')).toBeVisible()
  expect(screen.getByText(/^HPP 5 pcs yang terjual belum lengkap/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'W-001-WLF' })).toHaveAttribute(
    'href',
    `/products/${modelId}?tab=cost`,
  )
  expect(screen.getByRole('link', { name: /^Penjualan Rp/ })).toHaveAttribute(
    'href',
    expect.stringContaining('/reports/sales?by=document'),
  )
})

it('tells someone who may not see salaries that these are left out', async () => {
  openReport('/reports/profit', profit, {
    roles: ['finance'],
    permissions: ['view_cost'],
  })
  expect(await screen.findByText(/Gaji karyawan belum dikurangi/)).toBeVisible()
  expect(screen.getByText(/gaji dan sewa tidak ikut/)).toBeVisible()
})

it('keeps costs from people without the permission', async () => {
  openReport('/reports/profit', profit, { roles: ['admin'] })
  expect(
    await screen.findByText('Belum ada izin untuk ini. Minta ke admin atau owner.'),
  ).toBeVisible()
})

it('goes from the stock of a place to its models and the product', async () => {
  const kept = { opening: 1, came_in: 5, went_out: 2, closing: 4, price_value: 400_000 }
  const { user, asked } = openReport('/reports/stock', {
    place: [reportRow(placeId, kept, { name: 'Toko contoh', record_id: placeId })],
    model: [reportRow(modelId, kept, { name: 'W-001-WLF', record_id: modelId })],
  })
  await user.click(await (await stockRows()).findByRole('link', { name: /Toko contoh/ }))
  expect(
    await (await stockRows()).findByRole('link', { name: /W-001-WLF/ }),
  ).toHaveAttribute('href', `/products/${modelId}`)
  expect(asked()).toMatchObject({ counted_by: 'model', only_place_ids: [placeId] })
})
