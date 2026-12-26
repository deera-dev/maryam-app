import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { fakeMasters } from '../../../../tests/fake-masters'
import { openSewing } from '../../../../tests/fake-sewing'
import { openApp } from '../../../../tests/fake-supabase'
import { showCards } from '../../../../tests/show-cards'
import { tableShown } from '../../../../tests/table-shown'

beforeEach(showCards)

function openHandedIn() {
  const opened = openSewing('/')
  opened.server.state.answers['POST /rest/v1/rpc/hand_in_sewing_card']?.(
    { is_incomplete: false, incomplete_note: '' } as never,
    new URLSearchParams(),
  )
  opened.user.history.push('/sewing-cards/first')
  return opened
}

it('records what passed and what is wrong, and can take it back', async () => {
  const { server, user } = openHandedIn()
  await user.click(await screen.findByRole('button', { name: 'Tambah yang cacat' }))
  const fault = within(screen.getByRole('group', { name: 'Cacat 1' }))
  await user.click(screen.getByRole('button', { name: 'Catat pemeriksaan' }))
  expect(await screen.findByText('Isi penyebab dan jumlah setiap cacat.')).toBeVisible()

  await user.selectOptions(fault.getByLabelText('Penyebab'), 'Jahitan miring')
  await user.selectOptions(fault.getByLabelText('Tindakan'), 'Rusak permanen')
  await user.selectOptions(fault.getByLabelText('Warna'), '2 · Putih')
  await user.type(fault.getByLabelText('Jumlah pcs'), '9')
  await user.click(screen.getByRole('button', { name: 'Catat pemeriksaan' }))
  expect(await screen.findByText(/lebih banyak dari yang belum diperiksa/)).toBeVisible()
  await user.clear(fault.getByLabelText('Jumlah pcs'))
  await user.type(fault.getByLabelText('Jumlah pcs'), '2')
  expect(screen.getByText('Lolos 10 pcs')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Catat pemeriksaan' }))

  const rounds = await screen.findByRole('list', { name: 'Hasil pemeriksaan' })
  expect(rounds).toHaveTextContent('Lolos 10 · Rusak 2 (Jahitan miring)')
  expect(rounds).toHaveTextContent('Usulan potongan Rp 4.000, menunggu owner')
  expect(server.lastBody('record_inspection')).toMatchObject({
    sewing_card_id: 'first',
    items: [
      { sewing_card_item_id: 'line-1', outcome: 'passed', quantity: 7 },
      { sewing_card_item_id: 'line-2', outcome: 'passed', quantity: 3 },
      {
        sewing_card_item_id: 'line-2',
        outcome: 'rejected',
        reject_reason_id: 'crooked',
        quantity: 2,
      },
    ],
  })
  expect(screen.queryByRole('button', { name: 'Batalkan setoran' })).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Batalkan pemeriksaan terakhir' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(sheet.getByRole('button', { name: 'Batalkan pemeriksaan terakhir' }))
  expect(await screen.findByRole('button', { name: 'Batalkan setoran' })).toBeVisible()
  expect(server.lastBody('void_inspection')).toEqual({
    inspection_id: 'round-1',
    reason: 'Salah hitung',
  })
})

const proposal = {
  id: 'proposal',
  sewing_card_id: 'first',
  card_number: 'KJ-2612-0001',
  model_code: 'W-001-WLF',
  size_name: 'Midi',
  worker_code: '29',
  worker_name: 'Sari',
  reasons: 'Jahitan miring',
  inspected_on: '2026-12-25',
  quantity: 2,
  amount: 4000,
  decision: 'pending',
  decided_by_name: null,
  note: null,
}

function openDeductions(brand: Parameters<typeof fakeMasters>[2]) {
  const server = fakeMasters('workers', [], brand)
  server.state.answers['POST /rest/v1/rpc/list_deductions'] = () => [[proposal]]
  server.state.answers['POST /rest/v1/rpc/decide_deduction'] = () => [null, 204]
  return { server, user: openApp('/deductions') }
}

it('lets the owner decide on a deduction', async () => {
  const { server, user } = openDeductions({ is_owner: true, roles: [] })
  expect(await screen.findByText('Rp 4.000')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Potong upah' }))
  await waitFor(() =>
    expect(server.lastBody('decide_deduction')).toEqual({
      deduction_proposal_id: 'proposal',
      decision: 'deduct',
    }),
  )
})

it('shows deductions to sewing without the choice', async () => {
  openDeductions({ roles: ['sewing'] })
  expect(await screen.findByText('Menunggu owner')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Potong upah' })).toBeNull()
})

it('searches, narrows and compares the deductions that were decided', async () => {
  const { server, user } = openDeductions({ is_owner: true, roles: [] })
  await user.click(await screen.findByRole('tab', { name: 'Sudah diputuskan' }))
  await screen.findByRole('list', { name: 'Potongan barang rusak' })
  expect(server.lastBody('list_deductions')).toMatchObject({
    only_decisions: ['deduct', 'waive'],
    sort: 'newest',
  })
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Tidak dipotong' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-25')
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await user.type(screen.getByRole('searchbox'), 'sari')
  await waitFor(() =>
    expect(server.lastBody('list_deductions')).toMatchObject({
      search: 'sari',
      only_decisions: ['waive'],
      inspected_from: '2026-12-01',
      inspected_until: '2026-12-25',
    }),
  )
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const { rows } = await tableShown('Potongan barang rusak')
  expect(rows[0]?.name).toContain('29 · Sari')
  expect(rows[0]?.cells.slice(0, 4)).toEqual([
    'Jahitan miring',
    '25 Des 2026',
    '2',
    '4.000',
  ])
  await user.click(screen.getByRole('button', { name: 'Urutkan Potongan (Rp)' }))
  await waitFor(() =>
    expect(server.lastBody('list_deductions')).toMatchObject({ sort: 'amount' }),
  )
})
