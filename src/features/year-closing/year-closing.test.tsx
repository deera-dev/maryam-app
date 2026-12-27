import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'

const last = {
  id: 'last',
  name: '2026',
  starts_on: '2026-01-02',
  ends_on: null,
  codes: 128,
  uncut_orders: 3,
  next_name: '2027',
  can_reopen: false,
}
const next = {
  ...last,
  id: 'next',
  name: '2027',
  starts_on: '2026-12-31',
  codes: 0,
  uncut_orders: 0,
  next_name: '2028',
  can_reopen: true,
}

function openPeriods(isOwner = true, periods: unknown[] = [last]) {
  const state = { periods }
  const server = fakeSupabase({
    brands: [sampleBrand({ roles: isOwner ? [] : ['admin'], is_owner: isOwner })],
    answers: {
      'POST /rest/v1/rpc/list_fiscal_periods': () => [state.periods],
      'POST /rest/v1/rpc/close_fiscal_period': () => {
        state.periods = [next, { ...last, ends_on: '2026-12-31', next_name: null }]
        return [null, 204]
      },
      'POST /rest/v1/rpc/reopen_fiscal_period': () => {
        state.periods = [last]
        return [null, 204]
      },
    },
  })
  server.keepSignedIn()
  return { server, user: openApp('/settings/year-closing') }
}

it('closes the year after saying what changes, and takes it back', async () => {
  const { server, user } = openPeriods()
  expect(await screen.findByText('128 kode')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Tutup buku 2026' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Tutup buku 2026' }))
  expect(sheet.getByText(/mulai lagi dari 001, masuk Periode 2027/)).toBeVisible()
  expect(server.sent('/rest/v1/rpc/close_fiscal_period')).toHaveLength(0)
  await user.click(sheet.getByRole('button', { name: 'Tutup buku 2026' }))
  expect(await screen.findByText('Tutup buku 2026 selesai')).toBeVisible()
  expect(server.sent('/rest/v1/rpc/close_fiscal_period').at(-1)?.body).toEqual({
    fiscal_period_id: 'last',
  })
  expect(await screen.findByText(/^2 Jan 2026 – 31 Des 2026 · 128 kode$/)).toBeVisible()
  expect(screen.queryByRole('button', { name: /^Tutup buku/ })).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Buka lagi 2026' }))
  const back = within(await screen.findByRole('dialog', { name: 'Buka lagi 2026' }))
  await user.click(back.getByRole('button', { name: 'Buka lagi 2026' }))
  expect(await screen.findByRole('button', { name: 'Tutup buku 2026' })).toBeVisible()
  expect(server.sent('/rest/v1/rpc/reopen_fiscal_period').at(-1)?.body).toEqual({
    fiscal_period_id: 'next',
  })
})

it('says there is nothing to close before the first cut', async () => {
  openPeriods(true, [])
  expect(await screen.findByText(/^Belum ada kode/)).toBeVisible()
  expect(screen.queryByRole('button', { name: /^Tutup buku/ })).toBeNull()
})

it('is only for the owner', async () => {
  const { server } = openPeriods(false)
  expect(
    await screen.findByText('Belum ada izin untuk ini. Minta ke admin atau owner.'),
  ).toBeVisible()
  expect(server.sent('/rest/v1/rpc/list_fiscal_periods')).toHaveLength(0)
})
