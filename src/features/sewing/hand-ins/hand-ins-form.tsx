import { useQueryClient } from '@tanstack/react-query'
import { type RefObject, useRef, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { describeError } from '@/shared/error-messages'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { signal } from '../scan-signal'
import { describeCards, describeMakers, describeTotal, HandInBar } from './hand-in-bar'
import { HandInFields, modeChoices } from './hand-in-fields'
import { recordHandIns } from './hand-in-requests'
import { handInRules, toHandIns } from './hand-in-rules'
import type { HandInMode } from './listed-cards'

const texts = messages.handIns

const labels = {
  maker: messages.scan.sewer,
  day: messages.sewingCard.handedInOn,
  cards: texts.list,
}

export type CodeReader = (text: string) => void

type HandInsFormProps = {
  draftId: string | undefined
  reader: RefObject<CodeReader | null>
}

export function HandInsForm({ draftId, reader }: HandInsFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { keepChoice, likelyChoice } = useLastChoice('hand-in-mode')
  const keptMode = () => (likelyChoice(modeChoices) || 'inspect') as HandInMode
  const [mode, setMode] = useState(keptMode)
  const [refusal, setRefusal] = useState('')
  const isSaving = useRef(false)
  const keptMaker = useRef('')

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'sewing_hand_in', recordId: null }}
      draftId={draftId}
      rules={handInRules(mode)}
      labels={labels}
      isWide
      load={async () => {
        isSaving.current = false
        return { maker: keptMaker.current, day: today(), cards: '[]' }
      }}
      save={async ({ maker, day, cards }, draft) => {
        isSaving.current = true
        setRefusal('')
        try {
          await recordHandIns(
            client,
            { brandId: brand.id, day, maker, cards: toHandIns(cards, mode) },
            draft,
          )
        } catch (error) {
          isSaving.current = false
          signal('blocked')
          setRefusal(describeError(error))
          throw error
        }
        signal('saved')
        keptMaker.current = maker.code ? JSON.stringify(maker) : ''
      }}
      describeSaved={({ cards, maker }) =>
        [
          describeCards(cards),
          describeTotal(cards, mode),
          describeMakers(cards, maker),
        ].join(' · ')
      }
      onSaved={() => {
        setMode(keptMode())
        void refreshRecords(queryClient)
      }}
      bar={(form, pending) => <HandInBar form={form} mode={mode} pending={pending} />}
    >
      {(form) => (
        <HandInFields
          form={form}
          mode={mode}
          refusal={refusal}
          reader={reader}
          isSaving={() => isSaving.current}
          onChangeMode={(next, isKept) => {
            setMode(next)
            form.clearErrors()
            if (isKept) keepChoice(next)
          }}
        />
      )}
    </DraftForm>
  )
}
