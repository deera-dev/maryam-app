import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCuttingWages } from '../../../tests/fake-cutting-wages'
import { namesShown } from '../../../tests/fake-masters'

it('lists the rates of every day, and cancels what has not started', async () => {
  const { server, user } = openCuttingWages('/settings/cutting-rates')
  expect(await namesShown('Daftar upah')).toEqual([
    'Mulai 30 Des 2026Belum berlaku2x gelaranRp 4.500BetulkanBatalkan',
    'Mulai 1 Des 2026Berlaku2x gelaranRp 4.0003x gelaranRp 5.000Betulkan',
  ])
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  await waitFor(() =>
    expect(screen.queryByText('Mulai 30 Des 2026')).not.toBeInTheDocument(),
  )
  expect(server.lastBody('cancel_cutting_rates')).toMatchObject({
    effective_from: '2026-12-30',
  })
})

it('sets a rate for every number of spreads', async () => {
  const { server, user } = openCuttingWages('/settings/cutting-rates')
  await user.click(await screen.findByRole('tab', { name: 'Ubah' }))
  expect(await screen.findByLabelText('2x gelaran')).toHaveValue('Rp 4.000')
  await user.click(screen.getByRole('button', { name: 'Tambah gelaran' }))
  await user.type(screen.getByLabelText('6x gelaran'), '8000')
  await user.clear(screen.getByLabelText('2x gelaran'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_cutting_rates')).toMatchObject({
      rates: [
        { spreads: 3, amount: 5000 },
        { spreads: 6, amount: 8000 },
      ],
    }),
  )
})

it('corrects a rate that was typed wrong, with the reason', async () => {
  const { server, user } = openCuttingWages('/settings/cutting-rates')
  const buttons = await screen.findAllByRole('button', { name: 'Betulkan' })
  await user.click(buttons[1] as HTMLElement)
  const rate = await screen.findByLabelText('2x gelaran')
  await user.clear(rate)
  await user.type(rate, '4200')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi alasannya dulu.')).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Salah ketik')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_cutting_rates')).toMatchObject({
      effective_from: '2026-12-01',
      new_start: '2026-12-01',
      reason: 'Salah ketik',
      rates: [
        { spreads: 2, amount: 4200 },
        { spreads: 3, amount: 5000 },
      ],
    }),
  )
})

it('needs at least one rate', async () => {
  const { server, user } = openCuttingWages('/settings/cutting-rates')
  await user.click(await screen.findByRole('tab', { name: 'Ubah' }))
  await user.clear(await screen.findByLabelText('2x gelaran'))
  await user.clear(screen.getByLabelText('3x gelaran'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi minimal satu tarif.')).toBeVisible()
  expect(server.lastBody('save_cutting_rates')).toBeUndefined()
})

it('fills in the spreads of many cuts at once', async () => {
  const { server, user } = openCuttingWages('/cutting/spreads', 'cutting')
  const first = await screen.findByLabelText(/^Jumlah gelaran.*baris 1$/)
  expect(screen.getByLabelText('Kode model, baris 2')).toHaveValue('W-004-WLF')
  await user.type(first, '51')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi 1 sampai 50.')).toBeVisible()
  await user.clear(first)
  await user.type(first, '2')
  expect(screen.getByText('1 kode terisi')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('set_cutting_spreads')).toMatchObject({
      cuts: [{ product_model_id: 'W-003-WLF', spreads: 2 }],
    }),
  )
})

it('takes the spreads from Excel', async () => {
  const { server, user } = openCuttingWages('/cutting/spreads', 'cutting')
  fireEvent.paste(await screen.findByLabelText('Kode model, baris 1'), {
    clipboardData: {
      getData: () => 'Kode\tGelaran\nw 003 wlf\t2\nW-004-WLF\t3\nW-003-WLF\t4\nX-1\t2',
    },
  })
  expect(await screen.findByText(/sudah diisi di atas/)).toBeVisible()
  expect(screen.getByText(/tidak ada di daftar/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(server.lastBody('set_cutting_spreads')).toBeUndefined()
})
