import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMemo, useRef } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatNumber, today } from '@/shared/format'
import { EmptyList } from '@/shared/list/empty-list'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { sewingStaff } from '../sewing-roles'
import { ManyCardsFields } from './many-cards-fields'
import {
  issueManyCards,
  type ModelToCard,
  modelsToCardQuery,
} from './many-cards-requests'
import { manyCardsRules } from './many-cards-rules'
import {
  addModels,
  countCards,
  filledLines,
  mostListed,
  readLines,
  waitingModels,
} from './typed-models'

const texts = messages.manyCards

export function ManyCardsPage() {
  return (
    <NewRecordPage
      title={messages.manyCards.title}
      formName="many_sewing_cards"
      page={{ to: '/sewing/cards/new' }}
      listPage={{ to: '/sewing' }}
      listTitle={messages.sewing.title}
      roles={sewingStaff}
    >
      {(draftId) => <OpenModels draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenModelsProps = { draftId: string | undefined }

function OpenModels({ draftId }: OpenModelsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const models = useQuery(modelsToCardQuery(client, brand.id))

  if (!models.data) {
    return models.isError ? (
      <RetryMessage error={models.error} onRetry={() => models.refetch()} />
    ) : (
      <Loading />
    )
  }
  return models.data.length > 0 ? (
    <ManyCardsForm draftId={draftId} models={models.data} />
  ) : (
    <EmptyList icon="needle">{texts.allCarded}</EmptyList>
  )
}

type ManyCardsFormProps = OpenModelsProps & { models: ModelToCard[] }

function ManyCardsForm({ draftId, models }: ManyCardsFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { models: asked = '' }: { models?: string } = useSearch({ strict: false })
  const wanted = useMemo(
    () => (asked && !draftId ? asked.split(',') : []),
    [asked, draftId],
  )
  const rules = useMemo(() => manyCardsRules(models), [models])
  const batch = useRef('')
  const query = modelsToCardQuery(client, brand.id)

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'many_sewing_cards', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{ taken_on: messages.issueCards.day, models: texts.models }}
      isWide
      load={async () => {
        const waiting = waitingModels(await queryClient.fetchQuery(query))
        const listed = wanted.length > 0 ? wanted : waiting.slice(0, mostListed)
        return { taken_on: today(), models: JSON.stringify(addModels([], listed)) }
      }}
      save={async (values, draft) => {
        try {
          batch.current = await issueManyCards(client, brand.id, values, draft)
        } catch (error) {
          queryClient.invalidateQueries({ queryKey: query.queryKey })
          throw error
        }
      }}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/print/sewing-cards',
          search: { batch: batch.current },
          replace: true,
        })
      }}
      total={(form) => {
        const lines = readLines(form.watch('models'), models)
        const filled = filledLines(lines)
        return (
          <>
            <span className="title text-2xl">
              {filled.length > 0
                ? texts.cards.replace('{amount}', formatNumber(countCards(filled)))
                : texts.nothingYet}
            </span>
            <span className="font-semibold">
              {texts.filled
                .replace('{filled}', formatNumber(filled.length))
                .replace('{listed}', formatNumber(lines.length))}
            </span>
          </>
        )
      }}
    >
      {(form) => <ManyCardsFields form={form} models={models} wanted={wanted} />}
    </DraftForm>
  )
}
