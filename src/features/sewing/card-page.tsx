import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'
import { CardContent } from './card-content'
import { cardHistoryTables } from './card-history'
import { getCard } from './card-requests'
import { CardStatusBadge } from './card-status'
import { sewingReaders } from './sewing-roles'

const texts = messages.sewingCard

export function CardPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingReaders}>
      <OpenCard />
    </RoleOnly>
  )
}

function OpenCard() {
  const client = useClient()
  const { cardId = '' } = useParams({ strict: false })
  const card = useQuery({
    queryKey: ['sewing_cards', 'detail', cardId],
    queryFn: () => getCard(client, cardId),
  })

  if (card.data === undefined) {
    return card.isError ? (
      <RetryPage error={card.error} onRetry={() => card.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (card.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/sewing-cards">{texts.title}</BackLink>}
      />
    )
  }
  const { number, status, model_code, product_model_id } = card.data
  const back = (
    <BackLink to="/sewing/$modelId" params={{ modelId: product_model_id }}>
      {model_code}
    </BackLink>
  )
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={number} isRecord back={back}>
        <CardStatusBadge status={status} />
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <CardContent card={card.data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="sewing_cards"
                recordId={cardId}
                tables={cardHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
