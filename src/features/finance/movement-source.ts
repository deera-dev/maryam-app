import type { RowPage } from '@/shared/list/list-table'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { CashMovement, MoneySource } from './cash-requests'

const texts = messages.cash

const sourcePages: Partial<Record<MoneySource, (recordId: string) => RowPage>> = {
  purchase: (purchaseId) => ({ to: '/purchases/$purchaseId', params: { purchaseId } }),
  cash_advance: (workerId) => ({ to: '/cash-advances/$workerId', params: { workerId } }),
  wage_payment: (slipId) => ({ to: '/payroll/slips/$slipId', params: { slipId } }),
  salary_payment: (slipId) => ({ to: '/salaries/slips/$slipId', params: { slipId } }),
  staff_cash_advance: (staffId) => ({
    to: '/salaries/staff/$staffId',
    params: { staffId },
  }),
  sales_order: (orderId) => ({ to: '/orders/$orderId', params: { orderId } }),
  payable_payment: (paymentId) => ({
    to: '/finance/debts/payments/$paymentId',
    params: { paymentId },
  }),
  sale: (saleId) => ({ to: '/sales/$saleId', params: { saleId } }),
  sales_return: (returnId) => ({
    to: '/sales/returns/$returnId',
    params: { returnId },
  }),
  cash_closing: (closingId) => ({
    to: '/cash-closings/$closingId',
    params: { closingId },
  }),
  cash_entry: (entryId) => ({ to: '/finance/entries/$entryId', params: { entryId } }),
}

export function sourcePage({ source_type, record_id }: CashMovement) {
  return sourcePages[source_type]?.(record_id) ?? null
}

export function describeAbout({
  amount,
  other_account_name: other,
  description,
}: CashMovement) {
  const direction = amount < 0 ? texts.toAccount : texts.fromAccount
  return joinFacts([other && direction.replace('{account}', other), description])
}
