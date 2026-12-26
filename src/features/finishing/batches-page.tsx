import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { Database } from '@/lib/database.types'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { inUse } from '@/shared/records/use-choices'
import { ReceiveLink, ReceiveRow } from '@/shared/stock/receive-row'
import { useReceivingPlaces } from '@/shared/stock/receiving-places'
import { formatPieces } from '@/shared/stock/stock-lines'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { Button } from '@/shared/ui/button'
import { type BatchRow, listBatches } from './batch-requests'
import { BatchStatus } from './batch-status'
import { batchReaders, finishingStaff } from './finishing-roles'

const texts = messages.finishingBatch

const batchTable: ListTable<BatchRow, Database['public']['Enums']['quantity_sort']> = {
  label: texts.title,
  name: ({ model_codes }) => model_codes,
  detail: ({ document_number }) => document_number,
  badge: ({ status }) => <BatchStatus status={status} />,
  page: ({ id }) => ({ to: '/finishing/batches/$batchId', params: { batchId: id } }),
  columns: [
    {
      id: 'date',
      label: messages.stockMovement.date,
      sort: 'newest',
      text: ({ created_at }) => formatDayAndTime(created_at),
    },
    {
      id: 'warehouse',
      label: texts.warehouse,
      text: ({ location_name }) => location_name,
    },
    {
      id: 'recorder',
      label: messages.supplyUsage.recordedBy,
      text: ({ created_by_name }) => created_by_name,
    },
    {
      id: 'quantity',
      label: texts.sentPieces,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
    },
    {
      id: 'received',
      label: texts.receivedPieces,
      amount: ({ received_quantity }) => received_quantity,
    },
  ],
}

export function BatchesPage() {
  return (
    <RoleOnly title={texts.title} roles={batchReaders}>
      <BatchList />
    </RoleOnly>
  )
}

function BatchList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const locations = inUse(useStockLocations().data)
  const places = useReceivingPlaces()

  const receive = ({ id, status, location_name, document_number }: BatchRow) =>
    status === 'sent' && places.includes(location_name) ? (
      <ReceiveLink
        name={document_number}
        page={{ to: '/finishing/batches/$batchId/receive', params: { batchId: id } }}
      />
    ) : null

  return (
    <ListScreen
      key={brand.id}
      screen="finishing-batches"
      icon="crate"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        { id: 'dates', label: messages.stockMovement.date, options: [], isDates: true },
        { id: 'locations', label: texts.warehouse, options: locations },
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(texts.statuses),
        },
      ]}
      queryKey={['finishing', 'batches', brand.id]}
      loadPage={(page) => listBatches(client, brand.id, page)}
      empty={texts.empty}
      table={{ ...batchTable, action: receive }}
      action={
        holdsRole(brand, finishingStaff) ? (
          <Button asChild className="sm:self-start">
            <Link to="/finishing/batches/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <ReceiveRow action={receive(row)}>
          <Link
            to="/finishing/batches/$batchId"
            params={{ batchId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.model_codes}
              detail={joinFacts([
                row.document_number,
                formatPieces(row.quantity),
                row.location_name,
                formatDayAndTime(row.created_at),
                row.created_by_name,
              ])}
              badge={<BatchStatus status={row.status} />}
            />
          </Link>
        </ReceiveRow>
      )}
    </ListScreen>
  )
}
