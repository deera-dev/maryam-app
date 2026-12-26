import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFabrics } from '../../../tests/fake-fabrics'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('lists what came in, and narrows it by date', async () => {
  const { server, user } = openFabrics('/fabrics/lots')
  const [paid, owed] = await namesShown('Bahan masuk')
  expect(paid).toContain('Rp 400.000')
  expect(owed).toContain('20 yard, sisa 5 yard')
  expect(owed).toContain('Tempo')

  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-24')
  await user.click(sheet.getByRole('checkbox', { name: 'Tempo' }))
  await waitFor(() =>
    expect(server.lastBody('list_fabric_lots')).toMatchObject({
      purchased_from: '2026-12-01',
      purchased_until: '2026-12-24',
      only_payments: ['credit'],
    }),
  )
  await user.keyboard('{Escape}')
  const dates = await screen.findByRole('button', { name: /Hapus filter .*Des 2026/ })
  await user.click(dates)
  await waitFor(() =>
    expect(server.lastBody('list_fabric_lots')).not.toHaveProperty('purchased_from'),
  )
})

it('shows what came in of one fabric', async () => {
  const { server, user } = openFabrics('/fabrics/wolfis')
  await user.click(await screen.findByRole('tab', { name: 'Masuk' }))
  expect(await namesShown('Bahan masuk')).toHaveLength(2)
  expect(server.lastBody('list_fabric_lots')).toMatchObject({ only_fabric_id: 'wolfis' })
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const { headings, rows } = await tableShown('Bahan masuk')
  expect(headings.slice(1)).toEqual([
    'Warna',
    'Supplier',
    'Tanggal beli',
    'Masuk',
    'Sisa',
    'Harga per yard (Rp)',
    'Total (Rp)',
  ])
  expect(rows.map(({ cells }) => cells)).toEqual([
    ['1 Hitam', 'Toko Kain', '20 Des 2026', '20 yard', '20 yard', '20.000', '400.000'],
    ['1 Hitam', 'Toko Kain', '20 Des 2026 · Tempo', '20 yard', '5 yard', '20.000', '-'],
  ])
})
