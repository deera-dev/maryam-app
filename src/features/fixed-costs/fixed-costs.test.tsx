import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openFixedCosts, sampleSheet } from '../../../tests/fake-fixed-costs'

const page = '/settings/fixed-costs'
const save = () => screen.getByRole('button', { name: 'Simpan' })

it('shows the costs in use, per place', async () => {
  openFixedCosts(page)
  const production = await screen.findByRole('region', { name: 'Produksi' })
  expect(production).toHaveTextContent(
    /ListrikRp\s1.200GajiRp\s3.500Rp\s1.000.000 setahun, dibagi 300 pcsDitambah ke HPP produksiRp\s4.700$/,
  )
  expect(screen.getByRole('region', { name: 'Toko Satu' })).toHaveTextContent(
    /SewaRp\s2.000Ditambah waktu masuk Toko SatuRp\s2.000$/,
  )
  expect(screen.getByText('Mulai 1 Des 2026')).toBeVisible()
  expect(screen.getByText('Dipakai 12 kode yang dipotong di tanggal ini.')).toBeVisible()
})

it('takes the first costs from Excel, from the first cut on', async () => {
  const { server, user } = openFixedCosts(page, { current: null })
  await user.click(await screen.findByLabelText('Nama biaya, baris 1'))
  await user.paste(
    [
      'Rincian\tToko\tPer pcs\tTotal setahun\tPcs setahun',
      'Listrik\t\tRp 1.200\t\t',
      'Gaji\t\t\t1.000.000\t300',
      'Sewa\ttoko satu\t2000\t\t',
    ].join('\n'),
  )
  expect(screen.getByLabelText('Berlaku mulai')).toHaveValue('2026-10-26')
  const added = await screen.findByRole('region', { name: 'Tambahan per pcs' })
  expect(added).toHaveTextContent(/Ditambah ke HPP produksiRp\s4.700/)
  expect(added).toHaveTextContent(/Ditambah waktu masuk Toko SatuRp\s2.000/)
  expect(screen.getByLabelText('Per pcs, baris 2')).toHaveAttribute(
    'placeholder',
    '3.500',
  )
  await user.click(screen.getByLabelText('Rp 100'))
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_fixed_costs')).toMatchObject({
      starts_on: '2026-10-26',
      rounding_step: 100,
      is_confirmed: false,
      lines: [
        { name: 'Listrik', location_id: null, amount: 1200, yearly_total: null },
        { name: 'Gaji', amount: null, yearly_total: 1_000_000, yearly_pieces: 300 },
        { name: 'Sewa', location_id: 'shop', amount: 2000 },
      ],
    }),
  )
})

it('starts a change from what is in use', async () => {
  const { server, user } = openFixedCosts(page, { finals: 3 })
  await user.click(await screen.findByRole('tab', { name: 'Ubah' }))
  const cutting = await screen.findByLabelText('Per pcs, baris 1')
  expect(cutting).toHaveValue('1.200')
  expect(screen.getByLabelText('Untuk, baris 3')).toHaveValue('Toko Satu')
  await user.clear(cutting)
  await user.type(cutting, '1500')
  await user.click(
    await screen.findByRole('checkbox', {
      name: 'Hitung ulang juga 3 kode yang HPP-nya sudah final',
    }),
  )
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_fixed_costs')).toMatchObject({
      is_confirmed: true,
      lines: [{ amount: 1500 }, { yearly_total: 1_000_000 }, { location_id: 'shop' }],
    }),
  )
})

it('marks what cannot be right', async () => {
  const { server, user } = openFixedCosts(page, { current: null })
  await user.click(await screen.findByLabelText('Nama biaya, baris 1'))
  await user.paste(
    [
      'Nama biaya\tUntuk\tPer pcs\tTotal setahun\tPcs setahun',
      'Listrik\t\t1000\t5000\t10',
      'cutting\tToko Tiga\t1000\t\t',
      'Gaji\t\t\t5000\t',
      '\t\t\t\t10',
    ].join('\n'),
  )
  await user.click(save())
  expect(await screen.findByText('4 baris perlu dibetulkan.')).toBeVisible()
  for (const text of [
    'Pilih salah satu: per pcs, atau total setahun.',
    'Belum ada di daftar. Cek ejaannya.',
    'Isi perkiraan pcs setahun.',
    'Tulis nama biayanya.',
  ]) {
    expect(screen.getAllByText(text)[0]).toBeVisible()
  }
  expect(server.lastBody('save_fixed_costs')).toBeUndefined()
})

it('looks back at earlier costs and takes one back', async () => {
  const { server, user } = openFixedCosts(page, { opened: { changed_final_count: 2 } })
  await user.click(await screen.findByRole('tab', { name: 'Semua tanggal' }))
  const table = await screen.findByRole('table', { name: 'Semua tanggal' })
  await user.click(within(table).getByRole('link', { name: 'Mulai 1 Des 2026' }))
  await user.click(await screen.findByRole('button', { name: 'Batalkan biaya ini' }))
  const sheet = await screen.findByRole('dialog', { name: 'Batalkan biaya ini' })
  expect(sheet).toHaveTextContent('2 kode yang HPP-nya sudah final ikut berubah.')
  await user.type(within(sheet).getByLabelText('Alasan'), 'Salah ketik')
  await user.click(within(sheet).getByRole('button', { name: 'Batalkan biaya ini' }))
  await waitFor(() =>
    expect(server.lastBody('void_fixed_cost_sheet')).toEqual({
      fixed_cost_sheet_id: 'sheet',
      reason: 'Salah ketik',
    }),
  )
})

it('says who replaced costs that are no longer in use', async () => {
  const { user } = openFixedCosts(`${page}/sheet`, {
    opened: {
      ...sampleSheet,
      status: 'replaced',
      ends_on: '2026-12-10',
      voided_at: '2026-12-11T03:00:00Z',
      voided_by_name: 'Rina',
    },
  })
  expect(await screen.findByText(/^Diganti Rina, 11 Des 2026/)).toBeVisible()
  expect(screen.getByText('1 Des 2026 sampai 10 Des 2026')).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Batalkan biaya ini' }),
  ).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByRole('tabpanel', { name: 'Riwayat' })).toBeVisible()
})

it('stays closed for an admin', async () => {
  openFixedCosts(page, { isOwner: false })
  expect(
    await screen.findByText('Belum ada izin untuk ini. Minta ke admin atau owner.'),
  ).toBeVisible()
})
