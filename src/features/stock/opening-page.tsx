import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import type { HistoryTables } from '@/shared/history/describe-history'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { formatPieces, StockLines } from '@/shared/stock/stock-lines'
import { stockKeepers, stockReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { getOpening, type Opening, voidOpening } from './opening-requests'

const texts = messages.openingStock

const historyTables: HistoryTables = {
  stock_openings: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      product_model_id: { label: messages.cutting.code },
      location_id: { label: messages.location.title },
      note: { label: messages.purchase.noteShort },
    },
  },
  stock_movements: {
    added: messages.stockMovement.title,
    removed: messages.stockMovement.title,
    isShort: true,
    columns: {
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => formatPieces(Number(value)),
      },
    },
  },
}

export function OpeningPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <OpenOpening />
    </RoleOnly>
  )
}

function OpenOpening() {
  const client = useClient()
  const { openingId = '' } = useParams({ strict: false })
  const opening = useQuery({
    queryKey: ['stock', 'opening', openingId],
    queryFn: () => getOpening(client, openingId),
  })
  const back = <BackLink to="/stock/openings">{texts.title}</BackLink>

  if (opening.data === undefined) {
    return opening.isError ? (
      <RetryPage error={opening.error} onRetry={() => opening.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (opening.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  const { model_code, period_name, location_name, voided_at } = opening.data
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={model_code} isRecord back={back}>
        <p>{`${location_name} · ${messages.productModel.period} ${period_name}`}</p>
        {voided_at ? <StatusBadge status="voided" /> : null}
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <OpeningContent opening={opening.data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="stock_openings"
                recordId={openingId}
                tables={historyTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}

function OpeningContent({ opening }: { opening: Opening }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      <p className="title text-2xl">{formatPieces(opening.quantity)}</p>
      <StockLines label={texts.pieces} lines={opening.lines} />
      {opening.note ? <p className="break-words">{opening.note}</p> : null}
      <RecordStamps record={opening} />
      <Button asChild variant="outline" className="self-start">
        <Link to="/stock/models/$modelId" params={{ modelId: opening.product_model_id }}>
          {texts.seeStock}
        </Link>
      </Button>
      {holdsRole(brand, stockKeepers) ? (
        <Button asChild className="self-start">
          <Link to="/stock/openings/new">{texts.again}</Link>
        </Button>
      ) : null}
      {opening.can_void ? (
        <VoidRecord
          name="void-opening"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={opening.own_void_until}
          change={(reason) => voidOpening(client, opening.id, reason)}
        />
      ) : null}
    </div>
  )
}
