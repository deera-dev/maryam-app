import { Link } from '@tanstack/react-router'
import { formatDay, formatRupiah, today } from '@/shared/format'
import type { ListFile } from '@/shared/list/list-file'
import { fileRows } from '@/shared/list/list-file'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { Debt, DebtSort } from './debt-requests'

const texts = messages.debt

export const debtStatusFilter = {
  id: 'statuses' as const,
  label: texts.status,
  options: toOptions(texts.statuses),
}

type Standing = Pick<Debt, 'remaining' | 'due_date'> & { voided_at?: string | null }

export function DebtBadge({ debt }: { debt: Standing }) {
  if (debt.voided_at) return <StatusBadge status="voided" />
  if (debt.remaining === 0) return <StatusBadge status="done" label={texts.settled} />
  if (debt.due_date < today()) return <StatusBadge status="pending" label={texts.late} />
  return null
}

export function describeDebt(debt: Debt) {
  return joinFacts([
    debt.document_number,
    debt.remaining > 0 && texts.due.replace('{date}', formatDay(debt.due_date)),
    debt.paid > 0 &&
      texts.paidOf
        .replace('{paid}', formatRupiah(debt.paid))
        .replace('{amount}', formatRupiah(debt.amount)),
  ])
}

export function debtPage({ id, purchase_id }: Pick<Debt, 'id' | 'purchase_id'>) {
  return purchase_id
    ? { to: '/purchases/$purchaseId' as const, params: { purchaseId: purchase_id } }
    : { to: '/finance/debts/$debtId' as const, params: { debtId: id } }
}

type PayLinkProps = { debtId: string; supplierId: string; label?: string }

export function PayLink({ debtId, supplierId, label = texts.pay }: PayLinkProps) {
  return (
    <Button asChild size="sm" className="self-start">
      <Link
        to="/finance/debts/pay"
        search={{ supplier: supplierId, debt: debtId }}
        state={{ comesBack: true }}
      >
        {label}
      </Link>
    </Button>
  )
}

export function PayDebt({ debt }: { debt: Debt }) {
  return debt.remaining > 0 ? (
    <PayLink debtId={debt.id} supplierId={debt.supplier_id} />
  ) : null
}

export const debtTable: ListTable<Debt, DebtSort> = {
  label: texts.title,
  name: ({ supplier_name }) => supplier_name,
  detail: ({ document_number }) => document_number,
  badge: (debt) => <DebtBadge debt={debt} />,
  page: debtPage,
  action: (debt) => <PayDebt debt={debt} />,
  columns: [
    {
      id: 'due',
      label: texts.dueDate,
      sort: 'due',
      text: ({ due_date }) => formatDay(due_date),
    },
    { id: 'amount', label: texts.amountInTable, amount: ({ amount }) => amount },
    { id: 'paid', label: texts.paidInTable, amount: ({ paid }) => paid },
    {
      id: 'remaining',
      label: texts.remainingInTable,
      sort: 'remaining',
      amount: ({ remaining }) => remaining,
    },
  ],
}

export const debtFile: ListFile<Debt> = {
  name: texts.title.toLowerCase(),
  toRows: (debts) =>
    fileRows(
      [
        [messages.supplier.title, ({ supplier_name }) => supplier_name],
        [messages.cash.number, ({ document_number }) => document_number],
        [messages.purchase.date, ({ incurred_on }) => incurred_on],
        [texts.dueDate, ({ due_date }) => due_date],
        [texts.amountInTable, ({ amount }) => amount],
        [texts.paidInTable, ({ paid }) => paid],
        [texts.remainingInTable, ({ remaining }) => remaining],
      ],
      debts,
    ),
}
