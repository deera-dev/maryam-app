import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDayAndTime, formatNumber } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { formatPieces } from '@/shared/stock/stock-lines'
import { stockReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { Tabs } from '@/shared/ui/tabs'
import { countHistory } from './count-history'
import { type StockCount, voidStockCount } from './count-requests'
import { CountStatus } from './count-status'
import { CountDifferences, CountedModels } from './counted-models'
import { useStockCount } from './use-stock-count'

const texts = messages.stockCount

export function CountPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <OpenCount />
    </RoleOnly>
  )
}

function OpenCount() {
  const { countId = '' } = useParams({ strict: false })
  const { data, isError, error, refetch } = useStockCount(countId)
  const back = <BackLink to="/stock/counts">{texts.title}</BackLink>

  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={data.location_name} isRecord back={back}>
        <p>{data.document_number}</p>
        <CountStatus status={data.status} />
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <CountContent stockCount={data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="stock_counts"
                recordId={countId}
                tables={countHistory}
              />
            ),
          },
        ]}
      />
    </section>
  )
}

function CountContent({ stockCount }: { stockCount: StockCount }) {
  const client = useClient()
  const { id, models, status } = stockCount
  const difference = models.reduce((sum, model) => sum + model.difference, 0)

  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      <p className="title text-2xl">
        {difference > 0
          ? texts.differs.replace('{pieces}', formatPieces(difference))
          : texts.same}
      </p>
      {stockCount.can_count ? (
        <Button asChild className="self-start">
          <Link to="/stock/counts/models/new" search={{ count: id }}>
            {texts.countModel}
          </Link>
        </Button>
      ) : null}
      {models.length > 0 ? (
        <>
          <CountDifferences models={models} />
          <CountedModels stockCount={stockCount} />
        </>
      ) : (
        <p className="text-muted-foreground">{texts.noModels}</p>
      )}
      {stockCount.note ? <p className="break-words">{stockCount.note}</p> : null}
      <div className="flex flex-col gap-1">
        <RecordStamps record={stockCount} />
        {stockCount.finished_at ? (
          <p className="text-muted-foreground">
            {texts.finishedBy
              .replace('{name}', stockCount.finished_by_name ?? messages.history.system)
              .replace('{time}', formatDayAndTime(stockCount.finished_at))}
          </p>
        ) : null}
      </div>
      {stockCount.can_finish && models.length > 0 ? (
        <Button asChild className="self-start">
          <Link to="/stock/counts/$countId/finish" params={{ countId: id }}>
            {texts.finish}
          </Link>
        </Button>
      ) : null}
      {status === 'open' && !stockCount.can_finish && models.length > 0 ? (
        <p>{texts.waitsForAdmin.replace('{amount}', formatNumber(models.length))}</p>
      ) : null}
      {stockCount.can_void ? (
        <VoidRecord
          name="void-stock-count"
          title={texts.void}
          body={status === 'open' ? texts.voidOpenBody : texts.voidBody}
          ownVoidUntil={stockCount.own_void_until}
          change={(reason) => voidStockCount(client, id, reason)}
        />
      ) : null}
    </div>
  )
}
