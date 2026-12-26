import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { StaffBrand } from '@/shared/current-staff'
import { namesShown } from '../../../tests/fake-masters'
import { openSales } from '../../../tests/fake-sales'
import { closingAnswers } from '../../../tests/sample-closings'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'
import type { CashClosing } from './closing-requests'

beforeEach(showCards)

function openClosings(
  path: string,
  { brand, ...closing }: Partial<CashClosing> & { brand?: Partial<StaffBrand> } = {},
) {
  const { answers, moreMoney } = closingAnswers(closing)
  const opened = openSales(path, brand ? { brand } : {})
  Object.assign(opened.server.state.answers, answers)
  return { ...opened, moreMoney }
}

const counted = () => screen.findByLabelText('Uang di laci sekarang')

it('closes an even drawer with one number', async () => {
  const { server, user } = openClosings('/cash-closings/new')
  expect(await screen.findByText(/^Terakhir ditutup/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Kalau lacinya kosong, isi 0/)).toBeVisible()
  expect(screen.queryByText('Seharusnya ada')).toBeNull()
  await user.type(await counted(), '850000')
  expect(await screen.findByText('Pas, tidak ada selisih')).toBeVisible()
  expect(screen.getByText('Transfer, tidak di laci')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('heading', { name: 'TK-2612-0001' })).toBeVisible()
  expect(server.lastBody('close_drawer')).toMatchObject({
    location_id: 'store',
    recorded_amount: 850_000,
    counted_amount: 850_000,
  })
})

it('asks why the drawer differs, also when it is empty', async () => {
  const { server, user } = openClosings('/cash-closings/new')
  await user.type(await counted(), '0')
  expect(await screen.findByText(/^Kurang Rp.850\.000$/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tulis catatan untuk selisihnya.')).toBeVisible()
  await user.type(screen.getByLabelText('Catatan selisih'), 'Disetor ke bank')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('close_drawer')).toMatchObject({
      counted_amount: 0,
      note: 'Disetor ke bank',
    }),
  )
})

it('looks again when money came in meanwhile', async () => {
  const { server, user, moreMoney } = openClosings('/cash-closings/new')
  await user.type(await counted(), '850000')
  await screen.findByText('Pas, tidak ada selisih')
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/close_drawer': () => [{ code: 'CC001', message: 'changed' }, 400],
  })
  moreMoney(100_000)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Ada uang masuk atau keluar barusan/)).toBeVisible()
  expect(await screen.findByText(/^Kurang Rp.100\.000$/)).toBeVisible()
})

it('lets the owner mark a difference as checked', async () => {
  const { server, user } = openClosings('/cash-closings/closing', {
    can_check: true,
    brand: { roles: [], is_owner: true },
  })
  expect(await screen.findByText('Belum dicek')).toBeVisible()
  expect(screen.getByText('Salah kembalian')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Tandai sudah dicek' }))
  expect(await screen.findByText(/^Dicek Sari/)).toBeVisible()
  expect(server.lastBody('check_cash_closing')).toEqual({ cash_closing_id: 'closing' })
})

it('voids the last closing', async () => {
  const { server, user } = openClosings('/cash-closings/closing')
  await user.click(await screen.findByRole('button', { name: 'Batalkan tutup kas' }))
  const dialog = within(await screen.findByRole('dialog'))
  await user.type(dialog.getByRole('textbox'), 'Salah hitung')
  await user.click(dialog.getByRole('button', { name: /^Batalkan/ }))
  expect(await screen.findByText(/Dibatalkan Rina/)).toBeVisible()
  expect(server.lastBody('void_cash_closing')).toEqual({
    cash_closing_id: 'closing',
    reason: 'Salah hitung',
  })
})

it('lists closings, as rows and as a table', async () => {
  const { user } = openClosings('/cash-closings', { brand: { roles: ['finance'] } })
  const [short, even] = await namesShown('Riwayat tutup kas')
  expect(short).toMatch(/Kurang Rp.5\.000Toko 1 .* Salah kembalianBelum dicek/)
  expect(even).toContain('Pas, tidak ada selisih')
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  expect((await tableShown('Riwayat tutup kas')).headings).toContain('Selisih (Rp)')
})
