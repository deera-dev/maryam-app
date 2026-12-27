import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { today } from '@/shared/format'
import { openFinishing } from '../../../tests/fake-finishing'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('lists the jobs with their wage and adds one', async () => {
  const { server, user } = openFinishing('/settings/finishing-tasks', 'admin')
  expect(await namesShown('Pekerjaan finishing')).toEqual([
    'SetrikaRp 500 per pcs',
    'Pasang kancingUpahnya belum diisi',
  ])
  await user.click(screen.getByRole('link', { name: 'Tambah pekerjaan' }))
  await user.type(await screen.findByLabelText('Pekerjaan'), 'Buang benang')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(user.history.location.pathname).toBe('/settings/finishing-tasks'),
  )
  expect(server.lastBody('save_finishing_task')).toMatchObject({ name: 'Buang benang' })
})

it('changes the order of the jobs', async () => {
  const { server, user } = openFinishing('/settings/finishing-tasks/order', 'admin')
  await user.click(await screen.findByRole('button', { name: 'Naikkan Pasang kancing' }))
  await waitFor(() =>
    expect(server.lastBody('order_finishing_tasks')).toMatchObject({
      finishing_task_ids: ['button', 'iron'],
    }),
  )
  expect(await namesShown('Atur urutan')).toEqual(['Pasang kancing', 'Setrika'])
})

it('archives a job', async () => {
  const { server, user } = openFinishing('/settings/finishing-tasks/iron', 'admin')
  expect(await screen.findByLabelText('Pekerjaan')).toHaveValue('Setrika')
  await user.click(screen.getByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_finishing_task_archived')).toEqual({
      finishing_task_id: 'iron',
      archived: true,
    }),
  )
})

it('shows general and special wages, and cancels one that has not started', async () => {
  const { server, user } = openFinishing('/settings/finishing-rates', 'admin')
  expect(await namesShown('Daftar upah')).toEqual([
    'SetrikaSemua model · Mulai 1 Des 2026Rp 500Betulkan',
    'SetrikaW-002-WLF · Mulai 5 Jan 2030 · Belum berlakuRp 750BetulkanBatalkan',
  ])
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  await waitFor(() =>
    expect(server.lastBody('cancel_finishing_rate')).toEqual({
      finishing_rate_id: 'special',
    }),
  )
  await waitFor(async () => expect(await namesShown('Daftar upah')).toHaveLength(1))
})

it('corrects a wage that was typed wrong, with the reason', async () => {
  const { server, user } = openFinishing('/settings/finishing-rates', 'admin')
  const [general, special] = await screen.findAllByRole('button', { name: 'Betulkan' })
  if (!general || !special) throw new Error('Two wages are listed')
  await user.click(general)
  await user.clear(await screen.findByLabelText('Setrika, Semua model'))
  await user.type(screen.getByLabelText('Alasan'), 'Salah ketik')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Isi upahnya/)).toBeVisible()
  await user.type(screen.getByLabelText('Setrika, Semua model'), '600')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_finishing_rate')).toEqual({
      finishing_rate_id: 'base',
      amount: 600,
      new_start: '2026-12-01',
      reason: 'Salah ketik',
    }),
  )
  expect(await screen.findByText('Dibetulkan')).toBeVisible()

  await user.click(special)
  await user.clear(await screen.findByLabelText('Setrika, W-002-WLF'))
  await user.type(screen.getByLabelText('Alasan'), 'Tidak ada upah khusus')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_finishing_rate')).toMatchObject({
      finishing_rate_id: 'special',
      amount: null,
    }),
  )
})

it('shows earlier wages when asked', async () => {
  const { server, user } = openFinishing('/settings/finishing-rates', 'admin')
  await screen.findAllByRole('button', { name: 'Betulkan' })
  expect(server.lastBody('list_finishing_rates')).toMatchObject({ with_past: false })
  await user.click(screen.getByRole('button', { name: /^Filter/ }))
  await user.click(await screen.findByLabelText('Tampilkan juga yang lama'))
  await waitFor(() =>
    expect(server.lastBody('list_finishing_rates')).toMatchObject({ with_past: true }),
  )
})

it('changes the general wages', async () => {
  const { server, user } = openFinishing('/settings/finishing-rates', 'admin')
  await user.click(await screen.findByRole('tab', { name: 'Ubah umum' }))
  expect(await screen.findByLabelText('Setrika')).toHaveValue('Rp 500')
  await user.type(screen.getByLabelText('Pasang kancing'), '99999999')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Isi upahnya/)).toBeVisible()
  await user.clear(screen.getByLabelText('Pasang kancing'))
  await user.type(screen.getByLabelText('Pasang kancing'), '300')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_finishing_rates')).toMatchObject({
      effective_from: today(),
      rates: [
        { finishing_task_id: 'iron', amount: 500 },
        { finishing_task_id: 'button', amount: 300 },
      ],
    }),
  )
  expect(server.lastBody('save_finishing_rates')).not.toHaveProperty('product_model_id')
})

it('gives one model its own wage', async () => {
  const { server, user } = openFinishing('/settings/finishing-rates', 'admin')
  await user.click(await screen.findByRole('tab', { name: 'Khusus model' }))
  await user.click(screen.getByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF/ }))
  expect(await screen.findByLabelText('Setrika')).toHaveValue('')
  expect(screen.getByText('Umum Rp 500')).toBeVisible()
  await user.type(screen.getByLabelText('Setrika'), '800')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_finishing_rates')).toMatchObject({
      product_model_id: 'first',
      rates: [
        { finishing_task_id: 'iron', amount: 800 },
        { finishing_task_id: 'button', amount: null },
      ],
    }),
  )
})

it('keeps wages closed to finishing staff', async () => {
  openFinishing('/settings/finishing-rates')
  expect(await screen.findByText(/Belum ada izin untuk ini/)).toBeVisible()
})
