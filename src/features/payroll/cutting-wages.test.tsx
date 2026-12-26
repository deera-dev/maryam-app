import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openPayroll } from '../../../tests/fake-payroll'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

it('adds up the cuts of the week, each with its spreads and rate', async () => {
  const { state, user } = openPayroll('/')
  state.cuts = true
  user.history.push('/payroll/2026-12-26/sari')
  expect(await screen.findByText('Upah potong')).toBeVisible()
  expect(screen.getByText('Rp 900.000')).toBeVisible()
  expect((await namesShown('Rincian')).slice(-2)).toEqual([
    'Potong · W-003-WLF2x gelaran · 100 × Rp 4.000 · 24 Des 2026Rp 400.000',
    'Potong · W-004-WLF3x gelaran · 100 × Rp 5.000 · 24 Des 2026Rp 500.000',
  ])
  user.history.push('/payroll')
  expect((await namesShown('Bayar upah'))[0]).toContain('200 pcs dipotong')
})

it('prints every cut on the slip', async () => {
  const { state, user } = openPayroll('/')
  state.cuts = true
  state.status = 'unpaid'
  user.history.push('/print/payroll/2026-12-26/slips?slip=slip')
  const slip = await screen.findByRole('region', { name: '29 · Sari' })
  expect(slip).toHaveTextContent('W-003-WLF, 2x gelaran, 100 pcs × 4.000Rp 400.000')
  expect(slip).toHaveTextContent('W-004-WLF, 3x gelaran, 100 pcs × 5.000Rp 500.000')
  user.history.push('/print/payroll/2026-12-26/recap')
  expect(await screen.findByRole('columnheader', { name: 'Potong' })).toBeVisible()
})

it('says which cuts are still missing before the week is paid', async () => {
  const { state, user } = openPayroll('/')
  state.unpriced = 3
  user.history.push('/payroll')
  expect(await screen.findByText(/^3 potongan belum ada gelaran/)).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Isi gelaran' })).not.toBeInTheDocument()
})
