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
