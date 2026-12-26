import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { type ListedSheet, listSheets, type SheetSort } from './fixed-cost-requests'
import { describeDays, SheetStatusBadge } from './sheet-content'

const texts = messages.fixedCost
const filters = [
  {
    id: 'statuses' as const,
    label: messages.settings.statusLabel,
    options: toOptions(texts.statuses),
  },
]

const sheetTable: ListTable<ListedSheet, SheetSort> = {
  label: texts.valid,
  sort: 'newest',
  name: describeDays,
  detail: ({ names }) => names,
  badge: ({ status }) => <SheetStatusBadge status={status} />,
  page: ({ id }) => ({ to: '/settings/fixed-costs/$sheetId', params: { sheetId: id } }),
  columns: [
    {
      id: 'production',
      label: texts.productionInTable,
      amount: ({ production_total }) => production_total,
    },
    {
      id: 'stores',
      label: texts.storesInTable,
      amount: ({ store_total }) => store_total || null,
    },
  ],
}

export function SheetList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return (
    <RecordRows
      label={texts.all}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      empty={texts.empty}
      queryKey={['fixed_costs', 'sheets', brand.id]}
      loadPage={(page) => listSheets(client, brand.id, page)}
      table={sheetTable}
    >
      {(sheet) => (
        <Link
          to="/settings/fixed-costs/$sheetId"
          params={{ sheetId: sheet.id }}
          className={rowClasses}
        >
          <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
            <span className="break-words font-bold text-lg leading-tight">
              {describeDays(sheet)}
            </span>
            <span className="break-words text-muted-foreground">{sheet.names}</span>
            <SheetStatusBadge status={sheet.status} />
          </span>
          <span className="title shrink-0 text-xl">
            {formatRupiah(sheet.production_total)}
          </span>
        </Link>
      )}
    </RecordRows>
  )
}
