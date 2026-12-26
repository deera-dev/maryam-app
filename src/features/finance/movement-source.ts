import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { moneySourcePage } from '@/shared/money/money-source-page'
import type { CashMovement } from './cash-requests'

const texts = messages.cash

export function sourcePage({ source_type, record_id }: CashMovement) {
  return moneySourcePage(source_type, record_id)
}

export function describeAbout({
  amount,
  other_account_name: other,
  description,
}: CashMovement) {
  const direction = amount < 0 ? texts.toAccount : texts.fromAccount
  return joinFacts([other && direction.replace('{account}', other), description])
}
