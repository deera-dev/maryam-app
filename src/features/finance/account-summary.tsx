import { formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { AmountLine, AmountList } from '@/shared/records/amount-list'
import type { AccountBalance } from './cash-requests'

const texts = messages.cashBalance

function fact(text: string, amount: number) {
  return amount !== 0 && text.replace('{amount}', formatRupiah(amount))
}

function describeChanges({
  opening,
  money_in,
  money_out,
  moved,
  opened,
}: AccountBalance) {
  if (!money_in && !money_out && !moved && !opened) return ''
  return joinFacts([
    texts.opening.replace('{amount}', formatRupiah(opening)),
    fact(texts.in, money_in),
    fact(texts.out, -money_out),
    fact(texts.moved, moved),
    fact(texts.opened, opened),
  ])
}

export function AccountSummary({ accounts }: { accounts: AccountBalance[] }) {
  return (
    <AmountList title={texts.accounts} empty={messages.cash.noAccounts}>
      {accounts.map((account) => (
        <AmountLine
          key={account.cash_account_id}
          name={account.name}
          amount={formatRupiah(account.closing)}
          detail={describeChanges(account)}
          page={{
            to: '/finance/accounts/$cashAccountId',
            params: { cashAccountId: account.cash_account_id },
          }}
        />
      ))}
    </AmountList>
  )
}
