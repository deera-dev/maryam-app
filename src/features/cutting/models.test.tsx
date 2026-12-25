import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const row = {
  id: 'first',
  code: 'W-002-WLF',
  period_label: null as string | null,
  cutter_name: 'Wawan',
  main_fabric_name: 'MJF 256 Wolfis',
  cut_on: '2026-12-20',
  pieces: 1200,
  unit_cost: null as number | null,
  status: 'in_use',
}
const kept = {
  id: 'first',
  code: 'W-002-WLF',
  period_name: '2026',
  cutter_name: 'Wawan',
  main_fabric_name: 'MJF 256 Wolfis',
  cut_on: '2026-12-20',
  pieces: 10,
  note: null,
  created_at: '2026-12-25T07:20:00Z',
  created_by_name: 'Rina',
  archived_at: null as string | null,
  voided_at: null as string | null,
  voided_by_name: null as string | null,
  void_reason: null as string | null,
  can_void: true,
  own_void_until: '2026-12-25T07:35:00Z' as string | null,
  results: [
    {
      id: 'black',
      name: '1 · Hitam',
      quantity: 10,
      sizes: [
        { id: 'midi', name: 'Midi', quantity: 7 },
        { id: 'jumbo', name: 'Jumbo', quantity: 3 },
      ],
    },
  ],
}

function open(path: string, role: StaffRole = 'admin', price: number | null = null) {
  let model = kept
  const server = fakeMasters('fabrics', [], { roles: [role] })
  const usage = {
    id: 'usage',
    purchase_id: 'bl-1',
    code: 'BL-2612-0001-1',
    name: 'MJF 256 Wolfis',
    detail: '1 Hitam',
    unit: 'yard',
    quantity: 14.5,
    unit_price: price,
    total_price: price,
  }
  const entry = {
    action: 'create',
    before_data: null,
    hidden_columns: [],
    names: { black: '1 Hitam', midi: 'Midi', lot: 'BL-2612-0001-1' },
    staff_name: 'Rina',
    occurred_at: '2026-12-25T07:20:00Z',
    reason: null,
    permission_granted_by: null,
  }
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'GET /rest/v1/sizes': () => [[{ id: 'midi', name: 'Midi' }]],
    'POST /rest/v1/rpc/list_product_models': () => [
      [
        row,
        { ...row, id: 'twin', period_label: '25', unit_cost: 45_000, status: 'archived' },
      ],
    ],
    'POST /rest/v1/rpc/get_product_model': () => [[{ ...model, usages: [usage] }]],
    'POST /rest/v1/rpc/list_record_history': () => [
      [
        {
          ...entry,
          id: 2,
          source_table: 'cutting_results',
          after_data: { fabric_colorway_id: 'black', size_id: 'midi', quantity: 7 },
        },
        {
          ...entry,
          id: 1,
          source_table: 'fabric_usages',
          after_data: { fabric_lot_id: 'lot', quantity: 14.5 },
        },
      ],
    ],
    'POST /rest/v1/rpc/set_product_model_archived': ({
      archived,
    }: {
      archived: boolean
    }) => {
      model = { ...model, archived_at: archived ? '2026-12-25T07:20:00Z' : null }
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_cutting': ({ reason }: { reason: string }) => {
      model = {
        ...model,
        voided_at: '2026-12-25T07:25:00Z',
        voided_by_name: 'Rina',
        void_reason: reason,
        can_void: false,
      }
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}

it('lists models, with the year only where a code is used twice', async () => {
  const { server, user } = open('/')
  const [link] = await screen.findAllByRole('link', { name: 'Model dan potongan' })
  if (link) await user.click(link)
  expect(await namesShown('Model dan potongan')).toEqual([
    'W-002-WLF1.200 pcsMJF 256 Wolfis · Wawan · 20 Des 2026',
    'W-002-WLFPeriode 251.200 pcsMJF 256 Wolfis · Wawan · 20 Des 2026 · Modal bahan Rp 45.000 per pcsDiarsipkan',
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
  const { server, user } = open('/models/first', 'cutting')
  expect(await screen.findByRole('heading', { name: 'W-002-WLF' })).toBeVisible()
  expect(screen.getByText('Periode 2026')).toBeVisible()
  expect(await namesShown('Hasil potong')).toEqual(['1 · Hitam10 pcsMidi 7 · Jumbo 3'])
  expect(await namesShown('Kain dipakai')).toEqual([
    'MJF 256 Wolfis · 1 Hitam14,5 yardBL-2612-0001-1',
  ])
  expect(screen.queryByRole('button', { name: 'Arsipkan' })).not.toBeInTheDocument()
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
  const { user } = open('/models/first', 'admin', 290_000)
  expect((await namesShown('Kain dipakai'))[0]).toContain('Rp 290.000')
  await user.click(screen.getByRole('button', { name: 'Arsipkan' }))
  expect(await screen.findByRole('button', { name: 'Pulihkan' })).toBeVisible()
  expect(screen.getAllByText('Diarsipkan')[0]).toBeVisible()
})

it('tells the history of a cut in short lines', async () => {
  const { user } = open('/models/first')
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText('Hasil potong: 1 Hitam · Midi · 7 pcs')).toBeVisible()
  expect(screen.getByText('Kain dipakai: BL-2612-0001-1 · 14,5')).toBeVisible()
})
