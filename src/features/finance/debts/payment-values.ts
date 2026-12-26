import type { Debt } from '@/shared/debts/debt-requests'
import { today } from '@/shared/format'
import { moveBy } from '../period'
import { sumOf } from '../use-balances'
import { likelyDebts } from './split-payment'

export function chooseDebts(debts: Debt[]) {
  const amount = sumOf(debts, ({ remaining }) => remaining)
  return {
    debt_ids: debts.map(({ id }) => id).join(','),
    amount: amount > 0 ? String(amount) : '',
  }
}

export function preferDebt(debts: Debt[], debtId?: string) {
  const asked = debts.filter(({ id }) => id === debtId)
  return asked.length > 0 ? asked : likelyDebts(debts, moveBy('day', today(), 7))
}
