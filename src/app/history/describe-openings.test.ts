import { expect, it } from 'vitest'
import { savedEntry, savedOnce } from '../../../tests/fake-history'
import { describeSave, titleOf } from './describe-save'

const names = { cotton: 'Toko Kain', opening: 'SA-2612-0001', debt: 'NK-12' }

function tell(source_table: string, record_id: string, after_data: object) {
  const entry = savedEntry({
    source_table,
    record_id,
    document_number: null,
    action: 'create',
    before_data: null,
    after_data: { ...after_data },
  })
  const told = describeSave(savedOnce({ entries: [entry], names }))
  return { title: titleOf(told), page: told.page }
}

it('does not call the opening stock a purchase', () => {
  expect(tell('purchases', 'opening', { payment: 'opening' })).toEqual({
    title: 'Stok awal SA-2612-0001',
    page: { to: '/purchases/$purchaseId', params: { purchaseId: 'opening' } },
  })
  expect(tell('purchases', 'opening', { payment: 'cash' }).title).toMatch(/^Pembelian/)
})

it('opens the page of an old debt, and the list for a debt from a purchase', () => {
  const debt = { supplier_id: 'cotton', amount: 1000 }
  expect(tell('payables', 'debt', { ...debt, source_type: null })).toEqual({
    title: 'Utang lama NK-12',
    page: { to: '/finance/debts/$debtId', params: { debtId: 'debt' } },
  })
  expect(tell('payables', 'debt', { ...debt, source_type: 'purchase' }).page).toEqual({
    to: '/finance/debts',
  })
})

it('still knows what was voided', () => {
  const change = (source_table: string, record_id: string, first_data: object) =>
    titleOf(
      describeSave(
        savedOnce({
          entries: [
            savedEntry({
              source_table,
              record_id,
              action: 'void',
              before_data: { voided_at: null },
              after_data: { voided_at: '2026-12-26T07:20:00Z' },
              first_data: { ...first_data },
            }),
          ],
          names,
        }),
      ),
    )
  expect(change('purchases', 'opening', { payment: 'opening' })).toBe(
    'Stok awal SA-2612-0001',
  )
  expect(change('purchases', 'opening', { payment: 'credit' })).toMatch(/^Pembelian/)
  expect(change('payables', 'debt', { source_type: null })).toBe('Utang lama NK-12')
})
