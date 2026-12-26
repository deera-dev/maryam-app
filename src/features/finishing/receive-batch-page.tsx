import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { matchSent } from '@/shared/stock/received-amounts'
import { piecesOf, ReceiveBar, ReceivedGoods } from '@/shared/stock/received-goods'
import { formatPieces } from '@/shared/stock/stock-lines'
import { addPieces, filledPieces } from '@/shared/stock/typed-pieces'
import { type Batch, type BatchItem, receiveBatch } from './batch-requests'
import { sentModels } from './describe-batch'
import { batchReceivers } from './finishing-roles'
import { OpenedBatch } from './opened-batch'

const texts = messages.finishingBatch

function receivedRules(items: BatchItem[]) {
  const sent = new Map(items.map(({ id, quantity }) => [id, quantity]))
  return z.object({
    received: z
      .string()
      .transform((content) =>
        filledPieces(content).map(({ size, quantity }) => ({
          product_item_id: size,
          quantity,
        })),
      )
      .refine(
        (lines) =>
          lines.length === items.length &&
          lines.every(({ quantity }) => !Number.isNaN(quantity)),
        messages.delivery.checkReceived,
      )
      .refine(
        (lines) =>
          lines.every(
            ({ product_item_id: id, quantity }) => quantity <= (sent.get(id) ?? 0),
          ),
        texts.checkTooMany,
      ),
  })
}

export function ReceiveBatchPage() {
  return (
    <RoleOnly title={texts.receive} roles={batchReceivers}>
      <OpenedBatch>
        {(batch) => (
          <ScreenMessage
            title={texts.receive}
            body={
              batch.can_receive
                ? texts.toWarehouse.replace('{name}', batch.location_name)
                : texts.cannotReceive
            }
            back={
              <BackLink to="/finishing/batches/$batchId" params={{ batchId: batch.id }}>
                {batch.document_number}
              </BackLink>
            }
          >
            {batch.can_receive ? <ReceiveForm batch={batch} /> : null}
          </ScreenMessage>
        )}
      </OpenedBatch>
    </RoleOnly>
  )
}

function ReceiveForm({ batch }: { batch: Batch }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [rules] = useState(() => receivedRules(batch.items))
  const models = sentModels(batch.items)

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'receive_finishing', recordId: batch.id }}
      rules={rules}
      labels={{ received: messages.delivery.goods }}
      describe={{ received: (typed) => formatPieces(addPieces(typed)) }}
      load={async () => ({ received: matchSent(piecesOf(models)) })}
      save={({ received }, draft) => receiveBatch(client, batch.id, received, draft)}
      onSaved={() =>
        navigate({
          to: '/finishing/batches/$batchId',
          params: { batchId: batch.id },
          replace: true,
        })
      }
      bar={({ watch }, pending) => (
        <ReceiveBar models={models} value={watch('received')} pending={pending} />
      )}
    >
      {({ watch, setValue, formState }) => (
        <ReceivedGoods
          models={models}
          hint={texts.receiveHint}
          sentText={texts.handedAmount}
          value={watch('received')}
          error={formState.errors.received?.message}
          onChange={(received) =>
            setValue('received', received, { shouldValidate: formState.isSubmitted })
          }
        />
      )}
    </DraftForm>
  )
}
