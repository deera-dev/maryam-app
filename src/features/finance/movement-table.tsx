import { formatDay } from '@/shared/format'
import { fileRows, type ListFile } from '@/shared/list/list-file'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { CashMovement, CashOrder } from './cash-requests'
import { MovementBadge } from './movement-row'
import { describeAbout, sourcePage } from './movement-source'

const texts = messages.cash

export const movementTable: ListTable<CashMovement, CashOrder> = {
  label: texts.category,
  name: ({ category_name }) => category_name,
  detail: describeAbout,
  badge: (movement) => <MovementBadge movement={movement} />,
  page: sourcePage,
  columns: [
    {
      id: 'day',
      label: texts.day,
      sort: 'newest',
      text: ({ occurred_on }) => formatDay(occurred_on),
    },
    { id: 'number', label: texts.number, text: ({ document_number }) => document_number },
    {
      id: 'account',
      label: texts.account,
      text: ({ cash_account_name }) => cash_account_name,
    },
    {
      id: 'amount',
      label: texts.amountInTable,
      sort: 'amount',
      amount: ({ amount }) => amount,
      isSigned: true,
    },
    { id: 'balance', label: texts.balanceInTable, amount: ({ balance }) => balance },
  ],
}

export const movementFile: ListFile<CashMovement> = {
  name: texts.title.toLowerCase(),
  toRows: (movements) =>
    fileRows(
      [
        [texts.day, ({ occurred_on }) => occurred_on],
        [texts.number, ({ document_number }) => document_number],
        [texts.category, ({ category_name }) => category_name],
        [texts.about, (movement) => describeAbout(movement) || null],
        [texts.account, ({ cash_account_name }) => cash_account_name],
        [texts.moneyInFile, ({ amount }) => (amount > 0 ? amount : null)],
        [texts.moneyOutFile, ({ amount }) => (amount < 0 ? -amount : null)],
        [texts.balanceInTable, ({ balance }) => balance],
        [texts.recordedBy, ({ recorded_by_name }) => recorded_by_name],
      ],
      movements,
    ),
}
