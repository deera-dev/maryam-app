import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openModels } from '../../../tests/fake-models'

it('lists models, with the year only where a code is used twice', async () => {
  const { server, user } = openModels('/')
  const [link] = await screen.findAllByRole('link', { name: 'Model dan potongan' })
  if (link) await user.click(link)
  expect(await namesShown('Model dan potongan')).toEqual([
    'W-002-WLFMJF 256 Wolfis · Wawan · 20 Des 20261.200pcs',
    'W-002-WLF · 25MJF 256 Wolfis · Wawan · 20 Des 2026 · Modal sementara Rp 45.000 per pcsDiarsipkan1.200pcs',
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Wawan' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Midi' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Dibatalkan' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await waitFor(() =>
    expect(server.lastBody('list_product_models')).toMatchObject({
      only_cutter_ids: ['wawan'],
      only_size_ids: ['midi'],
      only_statuses: ['voided'],
      cut_from: '2026-12-01',
    }),
  )
})

it('shows a cut, and voids it with a reason', async () => {
  const { server, user } = openModels('/models/first', 'cutting')
  expect(await screen.findByRole('heading', { name: 'W-002-WLF' })).toBeVisible()
  expect(screen.getByText('Periode 2026')).toBeVisible()
  expect(await namesShown('Hasil potong')).toEqual(['1 · Hitam10 pcsMidi 7 · Jumbo 3'])
  expect(await namesShown('Kain dipakai')).toEqual([
    'MJF 256 Wolfis · 1 Hitam14,5 yardBL-2612-0001-1',
  ])
  expect(screen.queryByRole('button', { name: 'Arsipkan' })).not.toBeInTheDocument()
  expect(screen.queryByRole('tab', { name: 'Alat' })).not.toBeInTheDocument()
  expect(screen.queryByRole('tab', { name: 'Modal' })).not.toBeInTheDocument()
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
  const { user } = openModels('/models/first', 'admin', 290_000)
  expect((await namesShown('Kain dipakai'))[0]).toContain('Rp 290.000')
  await user.click(screen.getByRole('button', { name: 'Arsipkan' }))
  expect(await screen.findByRole('button', { name: 'Pulihkan' })).toBeVisible()
  expect(screen.getAllByText('Diarsipkan')[0]).toBeVisible()
})

it('tells the history of a cut in short lines', async () => {
  const { user } = openModels('/models/first')
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText('Hasil potong: 1 Hitam · Midi · 7 pcs')).toBeVisible()
  expect(screen.getByText('Kain dipakai: BL-2612-0001-1 · 14,5')).toBeVisible()
  expect(screen.getByText('Pemakaian alat dibatalkan')).toBeVisible()
})

it('shows the supplies of a cut with their purchase, and voids one', async () => {
  const { server, user } = openModels('/models/first', 'admin')
  await user.click(await screen.findByRole('tab', { name: 'Alat' }))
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
  const { user } = openModels('/models/first', 'finance', 290_000)
  await user.click(await screen.findByRole('tab', { name: 'Modal' }))
  expect(screen.getByText('Rp 77.000')).toBeVisible()
  expect(screen.getByText('Rp 480.000')).toBeVisible()
  expect(screen.getByText('Rp 770.000')).toBeVisible()
  expect(screen.getByText(/finishing belum dihitung/)).toBeVisible()
})
