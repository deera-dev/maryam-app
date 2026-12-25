import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { PriceListFields } from './price-list-fields'
import { getPriceList, savePriceList } from './price-list-requests'
import { priceListRules } from './price-list-rules'
import { readPrices } from './price-rows'
import { buildPricedModels, type PricedModels } from './priced-models'
import { productReaders } from './product-roles'

const texts = messages.priceList

export function PriceListPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="price_list"
      page={{ to: '/products/prices' }}
      listPage={{ to: '/products' }}
      listTitle={messages.product.title}
      roles={productReaders}
    >
      {(draftId) => <OpenPriceList draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenPriceListProps = { draftId: string | undefined }

function OpenPriceList({ draftId }: OpenPriceListProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const list = useQuery({
    queryKey: ['products', 'price-list', brand.id],
    queryFn: () => getPriceList(client, brand.id),
  })
  const models = useMemo(() => list.data && buildPricedModels(list.data), [list.data])

  if (!models) {
    return list.isError ? (
      <RetryMessage error={list.error} onRetry={() => list.refetch()} />
    ) : (
      <Loading />
    )
  }
  return models.choices.length > 0 ? (
    <PriceListForm draftId={draftId} models={models} />
  ) : (
    <p>{texts.noModels}</p>
  )
}

type PriceListFormProps = OpenPriceListProps & { models: PricedModels }

function PriceListForm({ draftId, models }: PriceListFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const rules = useMemo(() => priceListRules(models), [models])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'price_list', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{ rows: texts.table }}
      isWide
      load={async () => ({ rows: '' })}
      save={(values, draft) => savePriceList(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/products' })
      }}
      total={(form) => (
        <span className="title break-words text-2xl">
          {texts.count.replace(
            '{amount}',
            String(readPrices(form.watch('rows'), models).prices.length),
          )}
        </span>
      )}
    >
      {(form) => <PriceListFields form={form} models={models} />}
    </DraftForm>
  )
}
