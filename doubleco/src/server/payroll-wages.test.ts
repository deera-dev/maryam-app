import { expect, test } from 'vitest'
import { fixedAdditions } from './payroll-wages'

const line = {
  line_id: 'slip',
  sewing_wage: 400_000,
  finishing_wage: 0,
  finishing_pieces: 0,
  cutting_wage: 0,
  cutting_pieces: 0,
  additions: 50_000,
  deductions: 20_000,
  repayment: 30_000,
  new_advances: 10_000,
  transfer_amount: 410_000,
}

test('a slip that adds up shows nothing extra', () => {
  expect(fixedAdditions(line)).toEqual([])
})

test('a wage this app does not know yet still shows on the slip', () => {
  const paid = { ...line, finishing_wage: 15_000, transfer_amount: 500_000 }
  expect(fixedAdditions(paid)).toMatchObject([
    { amount: 15_000, notes: 'Upah finishing 0 pcs' },
    { amount: 75_000, notes: 'Upah lain, rinciannya di Maryam', isFixed: true },
  ])
})
