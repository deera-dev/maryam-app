import { useNavigate, useParams } from '@tanstack/react-router'
import { Controller } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { ReasonFields } from '@/shared/stock/reason-fields'
import { emptyReasons } from '@/shared/stock/typed-reasons'
import { finishStockCount, type StockCount } from './count-requests'
import { describeAmounts, describeItem, differs } from './counted-models'
import { finishRules } from './finish-rules'
import { useStockCount } from './use-stock-count'

const texts = messages.stockCount

export function FinishCountPage() {
  return (
    <RoleOnly title={texts.finish}>
      <OpenFinish />
    </RoleOnly>
  )
}

function OpenFinish() {
  const { countId = '' } = useParams({ strict: false })
  const { data, isError, error, refetch } = useStockCount(countId)

  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  const back = data ? (
    <BackLink to="/stock/counts/$countId" params={{ countId }}>
      {data.document_number}
    </BackLink>
  ) : (
    <BackLink to="/stock/counts">{texts.title}</BackLink>
  )
  if (!data?.can_finish) {
    return (
      <ScreenMessage
        title={texts.finish}
        body={data ? messages.error.countClosed : messages.settings.notFound}
        back={back}
      />
    )
  }
  return (
    <ScreenMessage title={texts.finish} back={back}>
      <FinishForm stockCount={data} />
    </ScreenMessage>
  )
}

function FinishForm({ stockCount }: { stockCount: StockCount }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const countId = stockCount.id
  const differences = stockCount.models.flatMap(({ code, items }) =>
    items.filter(differs).map((item) => ({
      id: item.id,
      name: `${code}, ${describeItem(item)}`,
      amounts: describeAmounts(item),
    })),
  )

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'finish_stock_count', recordId: countId }}
      rules={finishRules}
      labels={{ reasons: messages.void.reason }}
      load={async () => ({ reasons: emptyReasons(differences.map(({ id }) => id)) })}
      save={({ reasons }, draft) => finishStockCount(client, countId, reasons, draft)}
      onSaved={() =>
        navigate({ to: '/stock/counts/$countId', params: { countId }, replace: true })
      }
    >
      {({ control }) => (
        <>
          <p>{differences.length > 0 ? texts.finishHint : texts.finishSameHint}</p>
          <Controller
            control={control}
            name="reasons"
            render={({ field, fieldState }) => (
              <ReasonFields
                differences={differences}
                value={field.value}
                error={fieldState.error?.message}
                onChange={field.onChange}
              />
            )}
          />
        </>
      )}
    </DraftForm>
  )
}
