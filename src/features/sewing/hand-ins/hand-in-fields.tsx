import { type FocusEvent, type RefObject, useImperativeHandle, useRef } from 'react'
import { Controller } from 'react-hook-form'
import { toast } from 'sonner'
import { today } from '@/shared/format'
import { Hint } from '@/shared/hints/hint'
import { focusOnLaptop } from '@/shared/laptop'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { CardsToInspect } from '../inspections/cards-to-inspect'
import { describeMaker, MakerField } from '../maker-field'
import { CardList } from './card-list'
import { FoundCards } from './found-cards'
import { readMaker } from './hand-in-rules'
import type { CodeReader } from './hand-ins-form'
import { type HandInMode, listCard } from './listed-cards'
import { NumberField } from './number-field'
import { useCardFinder } from './use-card-finder'
import { type HandInsForm, useCardList } from './use-card-list'

const texts = messages.handIns

export const modeChoices: { value: HandInMode; label: string }[] = [
  { value: 'inspect', label: texts.modes.inspect },
  { value: 'only_hand_in', label: texts.modes.only_hand_in },
]

type HandInFieldsProps = {
  form: HandInsForm
  mode: HandInMode
  refusal: string
  reader: RefObject<CodeReader | null>
  isSaving: () => boolean
  onChangeMode: (mode: HandInMode, isKept: boolean) => void
}

export function HandInFields(props: HandInFieldsProps) {
  const { form, mode, refusal, reader, isSaving, onChangeMode } = props
  const { errors } = form.formState
  const list = useCardList(form)
  const finder = useCardFinder({ list, mode, isSaving })
  const listTop = useRef<HTMLDivElement>(null)
  const numberField = useRef<HTMLInputElement>(null)
  const hasPicked = useRef(false)
  const { code, name } = readMaker(form.watch('maker'))
  const chosenMaker = code ? describeMaker(code, name) : null

  useImperativeHandle(reader, () => (text) => void finder.read(text))

  function goOnToNumber({ currentTarget, target }: FocusEvent<HTMLElement>) {
    if (!hasPicked.current || !currentTarget.contains(target)) return
    hasPicked.current = false
    focusOnLaptop(numberField.current)
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <Hint name="handIns" />
      <fieldset className="min-w-0" onFocus={goOnToNumber}>
        <Controller
          control={form.control}
          name="maker"
          render={({ field, fieldState }) => (
            <MakerField
              label={messages.scan.sewer}
              hint={chosenMaker ? texts.sewerHint : undefined}
              chosen={chosenMaker}
              error={fieldState.error?.message}
              onPick={({ id: _, ...maker }) => {
                field.onChange(JSON.stringify(maker))
                hasPicked.current = true
              }}
            />
          )}
        />
      </fieldset>
      <SwitchField
        label={texts.mode}
        name="hand-in-mode"
        choices={modeChoices}
        chosen={mode}
        onChange={({ target }) => onChangeMode(target.value as HandInMode, true)}
      />
      <NumberField field={numberField} onFind={finder.find} />
      <FoundCards {...finder} onPick={finder.add} />
      <div ref={listTop} className="scroll-mt-4">
        <CardList
          list={list}
          mode={mode}
          chosenMaker={chosenMaker}
          problem={errors.cards?.message ?? refusal}
        />
      </div>
      <FormField
        label={messages.sewingCard.handedInOn}
        type="date"
        max={today()}
        error={errors.day?.message}
        {...form.register('day')}
      />
      <CardsToInspect
        isListed={list.has}
        onAdd={(cards) => {
          if (mode === 'only_hand_in' && list.cards.length === 0) {
            onChangeMode('inspect', false)
          }
          const isAllAdded = list.add(cards.map((card) => listCard(card, true)))
          if (!isAllAdded) toast(texts.full)
        }}
        onAddAll={() => listTop.current?.scrollIntoView?.({ behavior: 'smooth' })}
      />
    </div>
  )
}
