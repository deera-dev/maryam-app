import { useEffect, useRef } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { levelChoices } from '../level-choices'
import type { ManyCards, ModelToCard } from './many-cards-requests'
import type { ManyCardsInput } from './many-cards-rules'
import { ModelLine } from './model-line'
import { MoreModels } from './more-models'
import {
  addModels,
  filledLines,
  onlyModels,
  readLines,
  readModels,
  sameValue,
  type TypedModel,
} from './typed-models'

const texts = messages.manyCards

type ManyCardsFieldsProps = {
  form: UseFormReturn<ManyCardsInput, unknown, ManyCards>
  models: ModelToCard[]
  wanted: string[]
}

export function ManyCardsFields({ form, models, wanted }: ManyCardsFieldsProps) {
  const list = useRef<HTMLUListElement>(null)
  const { errors, isSubmitted } = form.formState
  const lines = readLines(form.watch('models'), models)
  const unleveled = lines.filter(({ model }) => model.wage_level === null)
  const latestCut = filledLines(lines)
    .map(({ model }) => model.cut_on)
    .sort()
    .at(-1)

  const change = (edit: (typed: TypedModel[]) => TypedModel[]) =>
    form.setValue('models', JSON.stringify(edit(readModels(form.getValues('models')))), {
      shouldValidate: isSubmitted,
    })
  const changeAll = (values: Partial<TypedModel>) =>
    change((typed) => typed.map((one) => ({ ...one, ...values })))

  useEffect(() => {
    if (wanted.length === 0) return
    const typed = readModels(form.getValues('models'))
    form.setValue('models', JSON.stringify(onlyModels(typed, wanted)))
  }, [form, wanted])

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-end gap-3 md:grid-cols-3">
        {unleveled.length > 0 ? (
          <SelectField
            label={texts.levelOfAll}
            choices={levelChoices}
            value={sameValue(unleveled.map(({ typed }) => typed.level))}
            onChange={({ target }) => changeAll({ level: target.value })}
          />
        ) : null}
        <FormField
          label={messages.issueCards.perCard}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={sameValue(lines.map(({ typed }) => typed.perCard))}
          onChange={({ target }) => changeAll({ perCard: target.value })}
        />
        <div
          className={unleveled.length > 0 ? 'col-span-2 md:col-span-1' : 'order-first'}
        >
          <FormField
            label={messages.issueCards.day}
            type="date"
            min={latestCut}
            max={today()}
            error={errors.taken_on?.message}
            {...form.register('taken_on')}
          />
        </div>
      </div>
      <p className="text-muted-foreground">{texts.hint}</p>
      <Controller
        control={form.control}
        name="models"
        render={({ field, fieldState }) => (
          <>
            {lines.length > 0 ? (
              <ul
                ref={(element) => {
                  list.current = element
                  field.ref({
                    focus: () =>
                      list.current
                        ?.querySelector<HTMLElement>('[aria-invalid=true]')
                        ?.focus(),
                  })
                }}
                aria-label={texts.models}
                className="panel"
              >
                {lines.map((line) => (
                  <ModelLine
                    key={line.model.id}
                    line={line}
                    showsMissing={isSubmitted}
                    onChange={(values) =>
                      change((typed) =>
                        typed.map((one) =>
                          one.id === line.model.id ? { ...one, ...values } : one,
                        ),
                      )
                    }
                    onRemove={() =>
                      change((typed) => typed.filter(({ id }) => id !== line.model.id))
                    }
                  />
                ))}
              </ul>
            ) : (
              <p>{texts.nothingWaits}</p>
            )}
            {fieldState.error ? (
              <p role="alert" className="text-destructive">
                {fieldState.error.message}
              </p>
            ) : null}
            <MoreModels
              models={models}
              listed={lines.map(({ typed }) => typed)}
              onAdd={(ids) => change((typed) => addModels(typed, ids))}
              onRemove={(id) => change((typed) => typed.filter((one) => one.id !== id))}
            />
          </>
        )}
      />
    </div>
  )
}
