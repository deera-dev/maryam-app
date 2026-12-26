import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { formatPieces } from '@/shared/stock/stock-lines'
import { locationKeepers } from '@/shared/stock/stock-roles'
import { addPieces } from '@/shared/stock/typed-pieces'
import { findGoodsLeft, getReceivedBatch } from './batch-goods'
import { sendGoods } from './delivery-requests'
import { SendFields } from './send-fields'
import { sendRules } from './send-rules'
import type { SendSearch } from './send-search'
import { useAskedGoods } from './use-asked-goods'
import { useLikelyRoute } from './use-likely-route'

const texts = messages.delivery

const labels = {
  from_location_id: texts.from,
  to_location_id: texts.to,
  pieces: messages.openingStock.pieces,
  note: messages.purchase.noteShort,
}

export function SendGoodsPage() {
  return (
    <NewRecordPage
      title={texts.send}
      formName="delivery_note"
      page={{ to: '/deliveries/new' }}
      listPage={{ to: '/deliveries' }}
      listTitle={texts.title}
      roles={locationKeepers}
    >
      {(draftId) => <SendForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function SendForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { findRoute, keepRoute } = useLikelyRoute()
  const { asked, takeAsked } = useAskedGoods()
  const [deliveryId] = useState(() => crypto.randomUUID())
  const queryClient = useQueryClient()
  const { batch: batchId }: SendSearch = useSearch({ strict: false })

  async function startFrom(id: string) {
    const batch = await getReceivedBatch(client, id)
    const route = await findRoute({ startsAt: batch?.location_id })
    if (!batch || route.from_location_id !== batch.location_id)
      return { route, goods: {} }
    const goods = await findGoodsLeft(client, queryClient, batch)
    if (Object.keys(goods).length === 0) toast(texts.nothingLeft)
    return { route, goods }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'delivery_note', recordId: batchId ?? null }}
      draftId={draftId}
      isNew
      rules={sendRules}
      labels={labels}
      load={async () => {
        if (batchId) {
          const { route, goods } = await startFrom(batchId)
          return { ...route, pieces: JSON.stringify(goods), note: '' }
        }
        const route = await findRoute({ isWarehouse: asked.length > 0 })
        return { ...route, pieces: await takeAsked(route), note: '' }
      }}
      save={async (values, draft) => {
        await sendGoods(
          client,
          { brand_id: brand.id, delivery_note_id: deliveryId, ...values },
          draft,
        )
        keepRoute(values)
      }}
      onSaved={() =>
        navigate({
          to: '/deliveries/$deliveryId',
          params: { deliveryId },
          replace: true,
        })
      }
      total={(form) => (
        <span className="title text-2xl">
          {formatPieces(addPieces(form.watch('pieces')))}
        </span>
      )}
    >
      {(form) => <SendFields form={form} />}
    </DraftForm>
  )
}
