import { expect, it } from 'vitest'
import { likelyDebts, splitPayment } from './split-payment'

const debts = [
  { id: 'old', remaining: 300, due_date: '2026-12-20' },
  { id: 'next', remaining: 500, due_date: '2027-01-02' },
]

it('pays the debt that is due first, and the next with what is left', () => {
  expect(splitPayment(debts, 450)).toEqual({
    items: [
      { payable_id: 'old', amount: 300 },
      { payable_id: 'next', amount: 150 },
    ],
    left: 0,
  })
})

it('leaves out debts that get nothing, and tells what is too much', () => {
  expect(splitPayment(debts, 300).items).toHaveLength(1)
  expect(splitPayment(debts, 1000).left).toBe(200)
  expect(splitPayment(debts, 0).items).toEqual([])
})

it('picks what is due, or else the first one', () => {
  expect(likelyDebts(debts, '2027-01-02')).toHaveLength(2)
  expect(likelyDebts(debts, '2026-12-01')).toEqual([debts[0]])
  expect(likelyDebts([], '2026-12-01')).toEqual([])
})
