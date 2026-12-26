import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { CashOrder } from './cash-requests'
import { type CashTransfer, listTransfers } from './entry-requests'
import { dateFilter, useAccountOptions } from './use-cash-filters'

const texts = messages.cashTransfer

const statusFilter = {
  id: 'statuses' as const,
  label: messages.purchase.statusLabel,
  options: toOptions(messages.purchase.status),
}

function describeRoute({ from_account_name, to_account_name }: CashTransfer) {
  return texts.route.replace('{from}', from_account_name).replace('{to}', to_account_name)
}

function VoidedBadge({ transfer }: { transfer: CashTransfer }) {
  return transfer.voided_at ? <StatusBadge status="voided" /> : null
}

const transferTable: ListTable<CashTransfer, CashOrder> = {
  label: texts.title,
  name: describeRoute,
  detail: ({ note }) => note ?? '',
  badge: (transfer) => <VoidedBadge transfer={transfer} />,
  page: ({ id }) => ({ to: '/finance/entries/$entryId', params: { entryId: id } }),
  columns: [
    {
      id: 'day',
      label: messages.cash.day,
      sort: 'newest',
      text: ({ occurred_on }) => formatDay(occurred_on),
    },
    {
      id: 'number',
      label: messages.cash.number,
      text: ({ document_number }) => document_number,
    },
    { id: 'fee', label: `${texts.feeShort} (Rp)`, amount: ({ fee }) => fee || null },
    {
      id: 'amount',
      label: messages.cash.amountInTable,
      sort: 'amount',
      amount: ({ amount }) => amount,
    },
  ],
}

export function TransfersPage() {
  return (
    <RoleOnly title={texts.title} roles="money">
      <TransferList />
    </RoleOnly>
  )
}

function TransferList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const accounts = useAccountOptions()

  return (
    <ListScreen
      key={brand.id}
      screen="cash-transfers"
      icon="moneyOut"
      title={texts.title}
      searchLabel={texts.search}
      sorts={messages.cash.sorts}
      filters={[
        dateFilter,
        { id: 'from' as const, label: texts.from, options: accounts },
        { id: 'to' as const, label: texts.to, options: accounts },
        statusFilter,
      ]}
      queryKey={['cash', 'transfers', brand.id]}
      loadPage={(page) => listTransfers(client, brand.id, page)}
      empty={texts.empty}
      table={transferTable}
      action={
        <Button asChild className="sm:self-start">
          <Link to="/finance/transfers/new">
            <Plus aria-hidden className="size-5" />
            {texts.add}
          </Link>
        </Button>
      }
    >
      {(transfer) => (
        <Link
          to="/finance/entries/$entryId"
          params={{ entryId: transfer.id }}
          className={rowClasses}
        >
          <RecordRow
            name={describeRoute(transfer)}
            detail={joinFacts([
              formatRupiah(transfer.amount),
              transfer.fee > 0 &&
                texts.withFee.replace('{amount}', formatRupiah(transfer.fee)),
              formatDay(transfer.occurred_on),
              transfer.document_number,
              transfer.note,
            ])}
            badge={<VoidedBadge transfer={transfer} />}
          />
        </Link>
      )}
    </ListScreen>
  )
}
