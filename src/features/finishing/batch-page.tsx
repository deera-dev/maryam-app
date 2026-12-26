import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDayAndTime } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { colorColumn, sizeColumn } from '@/shared/list/goods-columns'
import type { ListTable } from '@/shared/list/list-table'
import { RecordTable } from '@/shared/list/record-table'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { ScreenHeader } from '@/shared/screen-header'
import { formatPieces, StockLines } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { Tabs } from '@/shared/ui/tabs'
import { type Batch, type BatchItem, voidBatch } from './batch-requests'
import { BatchStatus } from './batch-status'
import {
  batchHistory,
  colorLines,
  countSent,
  groupByModel,
  returnedItems,
} from './describe-batch'
import { batchReaders } from './finishing-roles'
import { BatchesLink, OpenedBatch } from './opened-batch'
import { ShipBatch } from './ship-batch'

const texts = messages.finishingBatch

export function BatchPage() {
  return (
    <RoleOnly title={texts.title} roles={batchReaders}>
      <OpenedBatch>
        {(batch) => (
          <section className="flex flex-col gap-4 pb-6">
            <ScreenHeader title={batch.document_number} isRecord back={<BatchesLink />}>
              <p>{texts.toWarehouse.replace('{name}', batch.location_name)}</p>
              <BatchStatus status={batch.status} />
            </ScreenHeader>
            <Tabs
              tabs={[
                {
                  id: 'content',
                  label: messages.settings.content,
                  content: <BatchContent batch={batch} />,
                },
                {
                  id: 'history',
                  label: messages.history.title,
                  content: (
                    <RecordHistory
                      table="finishing_batches"
                      recordId={batch.id}
                      tables={batchHistory}
                    />
                  ),
                },
              ]}
            />
          </section>
        )}
      </OpenedBatch>
    </RoleOnly>
  )
}

function BatchContent({ batch }: { batch: Batch }) {
  const client = useClient()
  const isReceived = batch.received_at !== null
  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      <p className="title text-2xl">{formatPieces(countSent(batch.items))}</p>
      {batch.can_receive ? (
        <Button asChild className="self-start">
          <Link to="/finishing/batches/$batchId/receive" params={{ batchId: batch.id }}>
            {texts.receive}
          </Link>
        </Button>
      ) : null}
      <ShipBatch batch={batch} />
      <ReturnedPieces batch={batch} />
      {groupByModel(batch.items).map(({ id, code, items }) => (
        <StockLines key={id} label={code} lines={colorLines(items)} />
      ))}
      {batch.note ? <p className="break-words">{batch.note}</p> : null}
      <div className="flex flex-col gap-1">
        <RecordStamps record={batch} />
        {batch.received_at ? (
          <p className="text-muted-foreground">
            {messages.delivery.receivedBy
              .replace('{name}', batch.received_by_name ?? messages.history.system)
              .replace('{time}', formatDayAndTime(batch.received_at))}
          </p>
        ) : null}
      </div>
      {batch.can_void ? (
        <VoidRecord
          name="void-finishing-batch"
          title={texts.void}
          body={isReceived ? texts.voidReceivedBody : texts.voidBody}
          ownVoidUntil={batch.own_void_until}
          change={(reason) => voidBatch(client, batch.id, reason)}
        />
      ) : null}
    </div>
  )
}

const returnedTable: ListTable<BatchItem, never> = {
  label: messages.cutting.code,
  name: ({ model_code }) => model_code,
  columns: [
    colorColumn({ text: ({ color_name }) => color_name }),
    sizeColumn({ text: ({ size_name }) => size_name }),
    {
      id: 'quantity',
      label: messages.sewingCard.pieces,
      amount: ({ quantity }) => quantity,
    },
  ],
}

function ReturnedPieces({ batch }: { batch: Batch }) {
  const returned = returnedItems(batch.items)
  if (returned.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-bold text-lg">{texts.returned}</h2>
      <RecordTable label={texts.returned} rows={returned} table={returnedTable} />
    </section>
  )
}
