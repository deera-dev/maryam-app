import { useNavigate, useSearch } from '@tanstack/react-router'
import { useRef } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { formatPieces } from '@/shared/stock/stock-lines'
import { StockModelPicker } from '@/shared/stock/stock-model-picker'
import { locationKeepers } from '@/shared/stock/stock-roles'
import { addPieces } from '@/shared/stock/typed-pieces'
import { getStockCount, saveCountedModel } from './count-requests'
import { CountedPieces } from './counted-pieces'
import {
  type CountedInput,
  type CountedOutput,
  countedRules,
  typedBefore,
} from './counted-rules'
import { useStockCount } from './use-stock-count'

const texts = messages.stockCount

export type CountSearch = { count?: string; model?: string }

export function CountedModelPage() {
  const { count }: CountSearch = useSearch({ strict: false })
  return (
    <NewRecordPage
      title={texts.countModel}
      formName="counted_model"
      page={{ to: '/stock/counts/models/new' }}
      listPage={
        count
          ? { to: '/stock/counts/$countId', params: { countId: count } }
          : { to: '/stock/counts' }
      }
      listTitle={texts.title}
      roles={locationKeepers}
    >
      {(draftId) => <CountedModelForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function CountedModelForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { count = '', model = '' }: CountSearch = useSearch({ strict: false })
  const savedCount = useRef(count)

  return (
    <DraftForm
      key={`${count} ${model}`}
      target={{ brandId: brand.id, formName: 'counted_model', recordId: null }}
      draftId={draftId}
      rules={countedRules}
      labels={{
        stock_count_id: texts.title,
        product_model_id: messages.cutting.code,
        pieces: messages.openingStock.pieces,
      }}
      load={async () => {
        const opened = count && model ? await getStockCount(client, count) : null
        return {
          stock_count_id: count,
          product_model_id: model,
          pieces: typedBefore(opened?.models.find(({ id }) => id === model)),
        }
      }}
      save={async (values, draft) => {
        await saveCountedModel(client, values, draft)
        savedCount.current = values.stock_count_id
      }}
      onSaved={() =>
        navigate({
          to: '/stock/counts/$countId',
          params: { countId: savedCount.current },
          replace: true,
        })
      }
      total={(form) => (
        <span className="title text-2xl">
          {formatPieces(addPieces(form.watch('pieces')))}
        </span>
      )}
    >
      {(form) => <CountedFields form={form} />}
    </DraftForm>
  )
}

type CountedFieldsProps = { form: UseFormReturn<CountedInput, unknown, CountedOutput> }

function CountedFields({ form }: CountedFieldsProps) {
  const { control, watch, setValue, formState } = form
  const stockCount = useStockCount(watch('stock_count_id'))
  const modelId = watch('product_model_id')

  function pickModel(id: string) {
    if (id === modelId) return
    setValue('pieces', typedBefore(stockCount.data?.models.find((row) => row.id === id)))
    setValue('product_model_id', id, { shouldValidate: true })
  }

  return (
    <>
      {stockCount.data ? (
        <p className="font-semibold">
          {`${stockCount.data.location_name} · ${stockCount.data.document_number}`}
        </p>
      ) : null}
      <StockModelPicker
        modelId={modelId}
        error={formState.errors.product_model_id?.message}
        onPick={pickModel}
      />
      {modelId ? (
        <Controller
          control={control}
          name="pieces"
          render={({ field, fieldState }) => (
            <CountedPieces
              modelId={modelId}
              value={field.value}
              error={fieldState.error?.message}
              onChange={field.onChange}
            />
          )}
        />
      ) : null}
    </>
  )
}
