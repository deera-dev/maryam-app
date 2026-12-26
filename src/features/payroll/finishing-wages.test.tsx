import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openPayroll } from '../../../tests/fake-payroll'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('adds finishing work to the week of a worker', async () => {
  const { state, user } = openPayroll('/')
  state.finishing = 20
  user.history.push('/payroll/2026-12-26/sari')
  expect(await screen.findByText('Upah finishing')).toBeVisible()
  expect(screen.getByText('Rp 47.000')).toBeVisible()
  const { rows } = await tableShown('Rincian')
  expect(rows[1]?.name).toContain('Finishing · Setrika')
  expect(rows[1]?.cells.slice(1)).toEqual(['W-002-WLF', 'Rp 500', '', '20', '10.000'])
  user.history.push('/payroll')
  expect((await namesShown('Bayar upah'))[0]).toContain('15 pcs · 20 pcs finishing')
})

it('prints finishing work on the slip and in the recap', async () => {
  const { state, user } = openPayroll('/')
  state.finishing = 20
  state.status = 'unpaid'
  user.history.push('/print/payroll/2026-12-26/slips?slip=slip')
  const slip = await screen.findByRole('region', { name: '29 · Sari' })
  expect(slip).toHaveTextContent('Upah finishing, 20 pcsRp 10.000')
  user.history.push('/print/payroll/2026-12-26/recap')
  expect(await screen.findByRole('columnheader', { name: 'Finishing' })).toBeVisible()
  expect(screen.getAllByRole('cell', { name: '10.000' })[0]).toBeVisible()
})
