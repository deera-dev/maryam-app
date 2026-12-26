import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useState } from 'react'
import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { inUse } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { GoodsByModel } from '@/shared/stock/goods-by-model'
import { formatPieces } from '@/shared/stock/stock-lines'
import { addPieces, filledPieces } from '@/shared/stock/typed-pieces'
import {
  stockLocationsQuery,
  useStockLocations,
} from '@/shared/stock/use-stock-locations'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { handOverGoods } from './batch-requests'
import { FinishingModelPicker } from './finishing-model-picker'
import { finishingStaff } from './finishing-roles'
import { listGoodsLeft } from './model-requests'

const texts = messages.finishingBatch

const handOverRules = z.object({
  location_id: requiredChoice,
  pieces: z
    .string()
    .transform((content) =>
      filledPieces(content).map(({ size, quantity }) => ({
        product_item_id: size,
        quantity,
      })),
    )
    .refine((pieces) => pieces.length > 0, messages.openingStock.checkPieces)
    .refine(
      (pieces) => pieces.every(({ quantity }) => quantity > 0),
      messages.cutting.checkPieces,
    ),
  note: z.string().trim().max(500, messages.check.tooLong),
})

export function HandOverPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="finishing_batch"
      page={{ to: '/finishing/batches/new' }}
      listPage={{ to: '/finishing/batches' }}
      listTitle={texts.title}
      roles={finishingStaff}
    >
      {(draftId) => <HandOverForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function useLikelyWarehouse() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { likelyChoice, keepChoice } = useLastChoice('finishing-warehouse')

  return {
    keepWarehouse: keepChoice,
    async findWarehouse() {
      const locations = await queryClient
        .ensureQueryData(stockLocationsQuery(client, brand.id))
        .catch(() => [])
      const warehouses = locations.filter(({ kind }) => kind !== 'store')
      return likelyChoice(inUse(locations)) || likelyChoice(inUse(warehouses))
    },
  }
}

function HandOverForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()
  const { findWarehouse, keepWarehouse } = useLikelyWarehouse()
  const [batchId] = useState(() => crypto.randomUUID())
  const { model }: { model?: string } = useSearch({ strict: false })

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'finishing_batch', recordId: null }}
      draftId={draftId}
      rules={handOverRules}
      labels={{
        location_id: texts.warehouse,
        pieces: messages.openingStock.pieces,
        note: messages.purchase.noteShort,
      }}
      load={async () => ({
        location_id: await findWarehouse(),
        pieces: JSON.stringify(model ? { [model]: {} } : {}),
        note: '',
      })}
      save={async (values, draft) => {
        await handOverGoods(
          client,
          { brand_id: brand.id, finishing_batch_id: batchId, ...values },
          draft,
        )
        keepWarehouse(values.location_id)
      }}
      onSaved={() =>
        navigate({
          to: '/finishing/batches/$batchId',
          params: { batchId },
          replace: true,
        })
      }
      total={(form) => (
        <span className="title text-2xl">
          {formatPieces(addPieces(form.watch('pieces')))}
        </span>
      )}
    >
      {({ control, register, formState: { errors } }) => (
        <>
          <Controller
            control={control}
            name="location_id"
            render={({ field, fieldState }) => (
              <SelectField
                label={texts.warehouse}
                error={fieldState.error?.message}
                choices={[
                  { value: '', label: messages.form.choose },
                  ...inUse(locations.data, field.value),
                ]}
                {...field}
              />
            )}
          />
          <Controller
            control={control}
            name="pieces"
            render={({ field, fieldState }) => (
              <GoodsByModel
                value={field.value}
                onChange={field.onChange}
                itemsQuery={(modelId) => ({
                  queryKey: ['finishing', 'left', modelId],
                  queryFn: () => listGoodsLeft(client, modelId),
                })}
                fillText={texts.fillModel}
                fillAllText={texts.fillEverything}
              >
                {(pick) => (
                  <FinishingModelPicker error={fieldState.error?.message} {...pick} />
                )}
              </GoodsByModel>
            )}
          />
          <TextAreaField
            label={messages.purchase.note}
            error={errors.note?.message}
            {...register('note')}
          />
        </>
      )}
    </DraftForm>
  )
}
