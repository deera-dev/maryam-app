import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { modelId, openReport, placeId, reportRow } from '../../../tests/fake-report'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const sold = { documents: 2, quantity: 3, gross: 610_000, discount: 10_000 }
const sales = {
  day: [
    reportRow(
      '2026-12-24',
      { ...sold, amount: 600_000, shipping: 20_000 },
      {
        day: '2026-12-24',
      },
    ),
    reportRow(
      '2026-12-23',
      { ...sold, discount: 0, amount: 100_000, shipping: 0 },
      {
        day: '2026-12-23',
      },
    ),
  ],
  month: [reportRow('2026-12', { ...sold, amount: 700_000 }, { day: '2026-12-01' })],
  place: [
    reportRow(
      placeId,
      { ...sold, amount: 700_000 },
      {
        name: 'Toko contoh',
        record_id: placeId,
      },
    ),
  ],
  model: [
    reportRow(
      modelId,
      { quantity: 6, amount: 700_000, shipping: null },
      {
        name: 'W-001-WLF',
        record_id: modelId,
      },
    ),
  ],
  document: [
    reportRow(
      'one',
      { quantity: 3, amount: 600_000 },
      {
        name: 'ST-1',
        detail: 'Toko contoh',
        day: '2026-12-24',
        record_kind: 'sale',
        record_id: 'one',
      },
    ),
    reportRow(
      'two',
      { quantity: 4, amount: 200_000 },
      {
        name: 'PS-1',
        day: '2026-12-23',
        record_kind: 'sales_order',
        record_id: 'two',
      },
    ),
    reportRow(
      'three',
      { quantity: -1, amount: -100_000 },
      {
        name: 'RT-1',
        day: '2026-12-23',
        record_kind: 'sales_return',
        record_id: 'three',
      },
    ),
  ],
}

const rows = async (name = 'Laporan penjualan') =>
  within((await screen.findAllByRole('list', { name })).at(-1) as HTMLElement)

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T05:00:00Z'), toFake: ['Date'] })
})

it('opens this month, with the total of everything that was sold', async () => {
  const { asked } = openReport('/reports/sales', sales)
  expect(
    await (await rows()).findByRole('link', { name: /24 Des 2026/ }),
  ).toHaveTextContent(
    '24 Des 2026Rp 600.0002 nota3 pcsDiskon Rp 10.000Ongkir masuk Rp 20.000',
  )
  expect(screen.getByText('Rp 700.000')).toBeVisible()
  expect(screen.getByRole('combobox', { name: 'Waktu' })).toHaveValue('this_month')
  expect(screen.queryByRole('button', { name: /^Hapus filter/ })).not.toBeInTheDocument()
  expect(asked()).toMatchObject({
    report: 'sales',
    counted_by: 'day',
    from_day: '2026-12-01',
    until_day: '2026-12-24',
    sort: 'newest',
  })
})

it('goes from a month to its days, its receipts, and the receipt itself', async () => {
  const { user, asked } = openReport('/reports/sales?by=month&period=all', sales)
  await user.click(await (await rows()).findByRole('link', { name: /Desember 2026/ }))
  await user.click(await (await rows()).findByRole('link', { name: /24 Des 2026/ }))
  expect(await (await rows()).findByRole('link', { name: /ST-1/ })).toHaveAttribute(
    'href',
    '/sales/one',
  )
  expect(asked()).toMatchObject({
    counted_by: 'document',
    from_day: '2026-12-24',
    until_day: '2026-12-24',
  })
  expect((await rows()).getByRole('link', { name: /PS-1/ })).toHaveAttribute(
    'href',
    '/orders/two',
  )
  expect((await rows()).getByRole('link', { name: /RT-1/ })).toHaveAttribute(
    'href',
    '/sales/returns/three',
  )
})

it('counts another way, and remembers it for the next visit', async () => {
  const { user, asked } = openReport('/reports/sales', sales)
  await user.selectOptions(await screen.findByLabelText('Dihitung per'), 'Kode')
  await user.click(await (await rows()).findByRole('link', { name: /W-001-WLF/ }))
  await user.click(await screen.findByRole('button', { name: 'Hapus filter W-001-WLF' }))
  await waitFor(() => expect(asked()).not.toHaveProperty('of_id'))
  await user.selectOptions(screen.getByLabelText('Waktu'), 'Bulan lalu')
  await waitFor(() =>
    expect(asked()).toMatchObject({ from_day: '2026-11-01', until_day: '2026-11-30' }),
  )
  await user.selectOptions(screen.getByLabelText('Dihitung per'), 'Tempat')
  await user.click(await (await rows()).findByRole('link', { name: /Toko contoh/ }))
  await waitFor(() =>
    expect(asked()).toMatchObject({
      counted_by: 'document',
      only_place_ids: [placeId],
      from_day: '2026-11-01',
    }),
  )
  await user.click(screen.getByRole('link', { name: 'Stok' }))
  await screen.findByRole('heading', { name: 'Laporan stok' })
  await user.click(await screen.findByRole('link', { name: 'Penjualan' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Waktu')).toHaveDisplayValue('Bulan lalu'),
  )
  expect(screen.getByLabelText('Dihitung per')).toHaveDisplayValue('Tempat')
})

it('searches, filters and sorts in the database', async () => {
  const { user, asked } = openReport('/reports/sales?by=model', sales)
  await user.type(await screen.findByRole('searchbox'), 'w-0')
  await waitFor(() => expect(asked()).toMatchObject({ search: 'w-0' }))
  await user.click(screen.getByRole('button', { name: /^Filter/ }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(await sheet.findByRole('checkbox', { name: 'Toko contoh' }))
  fireEvent.change(sheet.getByLabelText('Dari tanggal'), {
    target: { value: '2026-12-05' },
  })
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(asked()).toMatchObject({ only_place_ids: [placeId], from_day: '2026-12-05' }),
  )
  await user.click(screen.getByRole('button', { name: /^Urutkan/ }))
  await user.click(await screen.findByRole('button', { name: 'Nama A-Z' }))
  await waitFor(() => expect(asked()).toMatchObject({ sort: 'name', search: 'w-0' }))
  await user.click(screen.getByRole('button', { name: 'Hapus filter' }))
  await waitFor(() => expect(asked()).not.toHaveProperty('from_day'))
})

it('says what to do when there is nothing yet', async () => {
  const { user } = openReport('/reports/sales', {})
  await user.click(await screen.findByRole('button', { name: 'Hapus filter' }))
  expect(await screen.findByText('Belum ada yang terjual.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Unduh' })).not.toBeInTheDocument()
})
