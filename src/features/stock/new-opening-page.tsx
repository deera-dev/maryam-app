import { useNavigate, useSearch } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { formatPieces } from '@/shared/stock/stock-lines'
import { stockKeepers } from '@/shared/stock/stock-roles'
import { addPieces } from '@/shared/stock/typed-pieces'
import { OpeningFields } from './opening-fields'
import { recordOpening } from './opening-requests'
import { openingRules } from './opening-rules'

const texts = messages.openingStock

const labels = {
  location_id: messages.location.title,
  product_model_id: messages.cutting.code,
  pieces: texts.pieces,
  note: messages.purchase.noteShort,
}

export function NewOpeningPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="opening_stock"
      page={{ to: '/stock/openings/new' }}
      listPage={{ to: '/stock/openings' }}
      listTitle={texts.title}
      roles={stockKeepers}
    >
      {(draftId) => <OpeningForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function OpeningForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { model = '' }: { model?: string } = useSearch({ strict: false })
  const [openingId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'opening_stock', recordId: null }}
      draftId={draftId}
      rules={openingRules}
      labels={labels}
      duplicate={{ field: 'product_model_id', message: texts.duplicate }}
      load={async () => ({
        location_id: '',
        product_model_id: model,
        pieces: '{}',
        note: '',
      })}
      save={(values, draft) =>
        recordOpening(
          client,
          { brand_id: brand.id, stock_opening_id: openingId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({
          to: '/stock/openings/$openingId',
          params: { openingId },
          replace: true,
        })
      }
      total={(form) => (
        <span className="title text-2xl">
          {formatPieces(addPieces(form.watch('pieces')))}
        </span>
      )}
    >
      {(form) => <OpeningFields form={form} />}
    </DraftForm>
  )
}
