import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { tableShown } from '../../../tests/table-shown'

it('keeps what is left, bought and used on one page', async () => {
  const server = fakeMasters('supplies', [])
  Object.assign(server.state.answers, choiceAnswers)
  server.state.answers['POST /rest/v1/rpc/list_supply_purchases'] = () => [[]]
  server.state.answers['POST /rest/v1/rpc/list_supply_usages'] = () => [
    [
      {
        id: 'usage-1',
        product_model_id: 'w1',
        model_code: 'W-001-WLF',
        supply_id: 'white',
        supply_name: 'Benang putih',
        unit: 'roll',
        quantity: 4.5,
        total_cost: 54_000,
        used_on: '2026-12-21',
        note: null,
        created_by_name: 'Rina',
        can_void: false,
        own_void_until: null,
        sources: [],
      },
    ],
  ]
  const user = openApp('/supplies')
  expect(await screen.findByText('Belum ada alat.')).toBeVisible()
  const tabs = within(screen.getByRole('navigation', { name: 'Alat' }))
  expect(tabs.getByRole('link', { name: 'Sisa' })).toHaveAttribute('aria-current', 'page')
  await user.click(tabs.getByRole('link', { name: 'Dibeli' }))
  expect(await screen.findByText('Belum ada pembelian alat.')).toBeVisible()
  expect(screen.getAllByRole('link', { name: 'Beli alat' })).toHaveLength(2)
  await user.click(screen.getByRole('link', { name: 'Dipakai' }))
  expect(await namesShown('Pemakaian alat')).toEqual([
    'W-001-WLFBenang putih · 4,5 roll · 21 Des 2026',
  ])
  expect(screen.getByRole('link', { name: 'Catat pemakaian' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  expect((await tableShown('Pemakaian alat')).rows[0]?.cells).toEqual([
    'Benang putih',
    '21 Des 2026',
    'Rina',
    '4,5 roll',
    '54.000',
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await waitFor(() =>
    expect(server.lastBody('list_supply_usages')).toMatchObject({
      used_from: '2026-12-01',
      sort: 'newest',
    }),
  )
})
