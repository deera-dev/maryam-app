import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { tableShown } from '../../../tests/table-shown'

const fabric = (changes: Record<string, unknown> = {}) => ({
  id: 'wolfis',
  name: 'Wolfis',
  vendor_code: 'MJF 256',
  short_code: 'WLF',
  unit: 'yard',
  type_name: 'Polos',
  supplier_name: 'Toko Kain',
  colors: [
    { name: '1 Hitam', remaining: 10.5 },
    { name: '2 Putih', remaining: 0 },
  ],
  remaining: 10.5,
  last_price: 20_000 as number | null,
  unused_capital: null as number | null,
  last_purchased_on: '2026-12-20' as string | null,
  archived_at: null as string | null,
  ...changes,
})

const lace = {
  id: 'lace',
  name: 'Brukat',
  vendor_code: null,
  short_code: 'BRK',
  unit: 'panel',
  colors: Array.from({ length: 8 }, (_, place) => ({
    name: `Warna ${place + 1}`,
    remaining: 8 - place,
  })),
  remaining: 36,
  last_price: null,
  last_purchased_on: null,
}

function open(rows = [fabric(), fabric(lace)], role: StaffRole = 'fabric_warehouse') {
  const server = fakeMasters('fabrics', rows, { roles: [role] })
  Object.assign(server.state.answers, choiceAnswers)
  return { server, user: openApp('/fabrics') }
}

it('switches a list to a table that holds the figures of each row', async () => {
  const { user } = open()
  expect(await namesShown('Bahan')).toHaveLength(2)
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const { headings, rows } = await tableShown('Bahan')
  expect(headings).toEqual([
    'Bahan',
    'Supplier',
    'Sisa per warna',
    'Sisa',
    'Harga terakhir (Rp)',
    'Terakhir masuk',
  ])
  expect(rows[0]?.name).toContain('MJF 256 Wolfis')
  expect(rows[0]?.cells).toEqual([
    'Toko Kain',
    '1 Hitam 10,5 · 2 Putih 0',
    '10,5 yard',
    '20.000',
    '20 Des 2026',
  ])
  expect(rows[1]?.cells.slice(1)).toEqual([
    'Warna 1 8 · Warna 2 7 · Warna 3 6 · Warna 4 5 · Warna 5 4 · Warna 6 3 · 2 warna lagi',
    '36 panel',
    '-',
    '',
  ])
  expect(screen.queryByRole('list', { name: 'Bahan' })).not.toBeInTheDocument()
})

it('keeps the table for the next list, until the cards are asked back', async () => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  const { user } = open()
  expect((await tableShown('Bahan')).rows).toHaveLength(2)
  await user.click(screen.getByRole('button', { name: 'Daftar' }))
  expect(await namesShown('Bahan')).toHaveLength(2)
  expect(localStorage.getItem('maryam-list-view:rina')).toBeNull()
})

it('sorts from the headings of the table', async () => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  const { server, user } = open()
  await user.click(await screen.findByRole('button', { name: 'Urutkan Sisa' }))
  await waitFor(() =>
    expect(server.lastBody('list_fabrics')).toMatchObject({ sort: 'stock' }),
  )
  const table = within(screen.getByRole('table', { name: 'Bahan' }))
  expect(table.getByRole('columnheader', { name: 'Sisa' })).toHaveAttribute(
    'aria-sort',
    'other',
  )
  expect(screen.getByRole('button', { name: 'Urutkan: Sisa terbanyak' })).toBeVisible()
})

it('leaves out the columns this person may not see', async () => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  open([fabric({ last_price: null, unused_capital: 210_000 })])
  const { headings } = await tableShown('Bahan')
  expect(headings).toContain('Modal sisa (Rp)')
  expect(headings).not.toContain('Harga terakhir (Rp)')
})

it('opens a row', async () => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  const { user } = open([fabric()])
  await user.click(await screen.findByRole('link', { name: 'MJF 256 Wolfis' }))
  await waitFor(() => expect(user.history.location.pathname).toBe('/fabrics/wolfis'))
})
