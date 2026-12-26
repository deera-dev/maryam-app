import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openSales } from '../../../tests/fake-sales'
import { sampleSale } from '../../../tests/sample-sales'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('takes goods back from the page of their sale, and shows the money first', async () => {
  const { server, user } = openSales('/sales/sale')
  await user.click(await screen.findByRole('link', { name: 'Retur barang' }))
  await screen.findByRole('heading', { name: 'Retur barang' })
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlah barang yang kembali.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Semuanya kembali' }))
  expect(await screen.findByText(/^Rp.699\.999$/)).toBeVisible()
  const set = within(screen.getByRole('group', { name: 'W-002-WLF Midi' }))
  await user.click(set.getByRole('button', { name: 'Kurangi 1 · Hitam' }))
  await user.click(set.getByRole('button', { name: 'Kurangi 2 · Putih' }))
  expect(await screen.findByText(/^Rp.233\.333$/)).toBeVisible()
  await user.click(screen.getByLabelText('Transfer'))
  await user.type(screen.getByLabelText('Alasan, boleh kosong'), 'Kekecilan')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('heading', { name: 'RT-2612-0001' })).toBeVisible()
  expect(server.lastBody('record_sales_return')).toMatchObject({
    sale_id: 'sale',
    items: [{ sale_item_id: 'red', quantity: 1 }],
    refund_method: 'transfer',
    reason: 'Kekecilan',
  })
  expect(screen.getByRole('link', { name: 'Jual penggantinya' })).toBeVisible()
})

it('offers only what was not returned yet', async () => {
  const [first, second] = sampleSale().lines
  const lines = [first, second].flatMap((line) => line ?? [])
  for (const item of lines[1]?.items ?? []) item.returned = 1
  const returns = [
    {
      id: 'return',
      document_number: 'RT-2612-0001',
      total: 233_333,
      created_at: '2026-12-26T04:20:00Z',
    },
  ]
  const { user } = openSales('/sales/sale', {
    sale: { lines, returns, payment_method: 'qris', status: 'returned' },
  })
  expect(await namesShown('Retur')).toHaveLength(1)
  expect(screen.getAllByText('Diretur 1 pcs')[0]).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Retur barang' }))
  expect(await screen.findByText('4 · Merah: sudah diretur semua')).toBeVisible()
  expect(screen.getByLabelText('Transfer')).toBeChecked()
})

it('says when nothing is left to return', async () => {
  openSales('/sales/sale/return', { sale: { can_return: false } })
  expect(await screen.findByText(/Tidak ada lagi barang/)).toBeVisible()
})

it('lists returns, as rows and as a table', async () => {
  const { server, user } = openSales('/sales/returns', { brand: { roles: ['finance'] } })
  const [first, second] = await namesShown('Retur')
  expect(first).toMatch(/Rp.233\.333Ani · RT-2612-0001 · dari ST-2612-0001 · 1 pcs/)
  expect(second).toContain('Dibatalkan')
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Dibatalkan' }))
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_sales_returns')).toMatchObject({
      only_statuses: ['voided'],
    }),
  )
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  expect((await tableShown('Retur')).headings).toContain('Uang kembali (Rp)')
})

it('voids a return', async () => {
  const { server, user } = openSales('/sales/returns/return')
  await user.click(await screen.findByRole('button', { name: 'Batalkan retur' }))
  const dialog = within(await screen.findByRole('dialog'))
  await user.type(dialog.getByRole('textbox'), 'Salah hitung')
  await user.click(dialog.getByRole('button', { name: /^Batalkan/ }))
  await waitFor(() =>
    expect(server.lastBody('void_sales_return')).toEqual({
      sales_return_id: 'return',
      reason: 'Salah hitung',
    }),
  )
  expect(await screen.findByText(/Dibatalkan Rina/)).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Jual penggantinya' })).toBeNull()
})
