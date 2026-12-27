import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { today } from '@/shared/format'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const workshop = () => ({
  id: 'x',
  code: 'CMT 1',
  name: 'Jahit Contoh',
  phone: '0812 0000 0001',
  note: null,
  archived_at: null as string | null,
})
const rates = [
  {
    effective_from: '2030-01-05',
    easy: 1500,
    medium: 2500,
    hard: 3500,
    status: 'upcoming',
  },
  {
    effective_from: '2026-12-01',
    easy: 1000,
    medium: 2000,
    hard: 3000,
    status: 'current',
  },
]

function open(path: string, shown: unknown[] = rates, role: StaffRole = 'admin') {
  const server = fakeMasters('sewing_workshops', [workshop()], { roles: [role] })
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/list_wage_rates': () => [shown],
    'POST /rest/v1/rpc/save_wage_rates': () => [null, 204],
    'POST /rest/v1/rpc/correct_wage_rates': () => [null, 204],
    'POST /rest/v1/rpc/cancel_wage_rates': () => [null, 204],
  })
  return { server, user: openApp(path) }
}

it('shows the wages with the day they start', async () => {
  const { user } = open('/settings')
  await user.click(await screen.findByRole('link', { name: 'Upah jahit' }))
  expect(await namesShown('Daftar upah')).toEqual([
    'Mulai 5 Jan 2030Belum berlakuS (mudah)Rp 1.500M (sedang)Rp 2.500L (susah)Rp 3.500BetulkanBatalkan',
    'Mulai 1 Des 2026BerlakuS (mudah)Rp 1.000M (sedang)Rp 2.000L (susah)Rp 3.000Betulkan',
  ])
})

it('cancels a wage that has not started', async () => {
  const { server, user } = open('/settings/wage-rates')
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  await waitFor(() =>
    expect(server.lastBody('cancel_wage_rates')).toMatchObject({
      effective_from: '2030-01-05',
    }),
  )
  expect(await screen.findByText('Dibatalkan')).toBeVisible()
})

it('starts from the current wages when they change', async () => {
  const { server, user } = open('/settings/wage-rates')
  await user.click(await screen.findByRole('tab', { name: 'Ubah' }))
  expect(await screen.findByLabelText('S (mudah)')).toHaveValue('Rp 1.000')
  await user.clear(screen.getByLabelText('M (sedang)'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Isi upahnya/)).toBeVisible()
  await user.type(screen.getByLabelText('M (sedang)'), '2200')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_wage_rates')).toMatchObject({
      easy: 1000,
      medium: 2200,
      hard: 3000,
      effective_from: today(),
    }),
  )
  expect(server.lastBody('save_wage_rates')).not.toHaveProperty('sewing_workshop_id')
})

it('corrects a wage that was typed wrong, with the reason', async () => {
  const { server, user } = open('/settings/wage-rates')
  const buttons = await screen.findAllByRole('button', { name: 'Betulkan' })
  await user.click(buttons[1] as HTMLElement)
  const medium = await screen.findByLabelText('M (sedang)')
  await user.clear(medium)
  await user.type(medium, '2100')
  await user.type(screen.getByLabelText('Alasan'), 'Salah ketik')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_wage_rates')).toMatchObject({
      effective_from: '2026-12-01',
      new_start: '2026-12-01',
      easy: 1000,
      medium: 2100,
      hard: 3000,
      reason: 'Salah ketik',
    }),
  )
  expect(await screen.findByText('Dibetulkan')).toBeVisible()
})

it('asks for the first wages', async () => {
  open('/settings/wage-rates', [])
  expect(await screen.findByText(/Belum ada upah/)).toBeVisible()
})

it('adds a workshop', async () => {
  const { server, user } = open('/settings/workshops')
  expect(await namesShown('Tempat jahit luar')).toEqual([
    'Jahit ContohKode CMT 1 · 0812 0000 0001',
  ])
  await user.click(screen.getByRole('link', { name: 'Tambah tempat jahit' }))
  await user.type(await screen.findByLabelText('Kode'), 'cmt?')
  await user.type(screen.getByLabelText('Nama tempat jahit'), 'Jahit Dua')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pakai huruf dan angka saja.')).toBeVisible()
  await user.clear(screen.getByLabelText('Kode'))
  await user.type(screen.getByLabelText('Kode'), 'cmt 2')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(user.history.location.pathname).toBe('/settings/workshops'))
  expect(server.lastBody('save_sewing_workshop')).toMatchObject({
    code: 'CMT 2',
    name: 'Jahit Dua',
  })
})

it('keeps the prices of a workshop with the workshop', async () => {
  const { server, user } = open('/settings/workshops/x')
  await user.click(await screen.findByRole('tab', { name: 'Harga' }))
  expect(await screen.findByLabelText('L (susah)')).toHaveValue('Rp 3.000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_wage_rates')).toMatchObject({
      sewing_workshop_id: 'x',
    }),
  )
})

it('archives a workshop', async () => {
  const { server, user } = open('/settings/workshops/x')
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_sewing_workshop_archived')).toEqual({
      sewing_workshop_id: 'x',
      archived: true,
    }),
  )
})

it('stays closed to sewing staff', async () => {
  open('/settings/wage-rates', rates, 'sewing')
  expect(await screen.findByText(/Belum ada izin untuk ini/)).toBeVisible()
})
