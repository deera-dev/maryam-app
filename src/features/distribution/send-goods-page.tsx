import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { formatPieces } from '@/shared/stock/stock-lines'
import { locationKeepers } from '@/shared/stock/stock-roles'
import { addPieces } from '@/shared/stock/typed-pieces'
import { sendGoods } from './delivery-requests'
import { SendFields } from './send-fields'
import { sendRules } from './send-rules'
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
  const [deliveryId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'delivery_note', recordId: null }}
      draftId={draftId}
      rules={sendRules}
      labels={labels}
      load={async () => ({
        ...(await findRoute()),
        pieces: '{}',
        note: '',
      })}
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
