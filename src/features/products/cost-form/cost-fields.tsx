import type { ReactNode } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useCurrentStaff } from '@/shared/current-staff'
import { writeRows } from '@/shared/entry-table/entry-rows'
import { messages } from '@/shared/messages'
import { MoneyField } from '@/shared/ui/money-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { recordedParts } from '../cost-parts'
import type { CostPart, ProductCosts } from '../cost-requests'
import { useCostNames } from './cost-names'
import type { CostsInput, CostsOutput } from './cost-rules'
import { CostSummary } from './cost-summary'
import { PartFields, type RowsValue } from './part-fields'
import { readCostRows, readTypedCosts } from './typed-costs'
import { useCountedCosts } from './use-counted-costs'

const texts = messages.costForm
const partsInOrder: CostPart[] = [
  'fabric',
  'supply',
  'cutting',
  'sewing',
  'finishing',
  'lining',
  'embroidery',
  'other',
]

const unusedFields: Partial<
  Record<CostPart, { field: 'without_supplies' | 'without_finishing'; label: string }>
> = {
  supply: { field: 'without_supplies', label: texts.withoutSupplies },
  finishing: { field: 'without_finishing', label: texts.withoutFinishing },
}

type CostFieldsProps = {
  modelId: string
  saved: ProductCosts
  form: UseFormReturn<CostsInput, unknown, CostsOutput>
}

export function CostFields({ modelId, saved, form }: CostFieldsProps) {
  const { brand } = useCurrentStaff()
  const typed = form.watch()
  const cost = useCountedCosts(modelId, typed, saved)
  const { formState, register, control } = form
  const names = useCostNames()
  const sources = new Map(
    recordedParts(cost, modelId, brand).map(({ id, source }) => [id, source]),
  )
  const value: RowsValue = {
    rows: readCostRows(typed.items),
    problems: formState.isSubmitted ? readTypedCosts(typed.items).problems : {},
    write: (rows) =>
      form.setValue('items', writeRows(rows), {
        shouldDirty: true,
        shouldValidate: formState.isSubmitted,
      }),
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <p className="max-w-xl">
          {cost.pieces > 0 ? texts.intro : `${texts.intro} ${texts.uncut}`}
        </p>
        {partsInOrder.map((part) => {
          const unused = unusedFields[part]
          const isUnused = unused !== undefined && typed[unused.field] === 'yes'
          return (
            <PartFields
              key={part}
              part={part}
              cost={cost}
              value={value}
              source={sources.get(part)}
              names={names}
              isUnused={isUnused}
            >
              {unused ? (
                <UnusedToggle
                  label={unused.label}
                  isOn={isUnused}
                  onChange={(isOn) =>
                    form.setValue(unused.field, isOn ? 'yes' : '', { shouldDirty: true })
                  }
                />
              ) : null}
            </PartFields>
          )
        })}
        <Panel title={texts.known}>
          <Controller
            control={control}
            name="known_cost"
            render={({ field, fieldState }) => (
              <MoneyField
                label={texts.knownField}
                hint={
                  cost.typed?.known_cost && !cost.typed.counts_known
                    ? texts.knownUnused
                    : texts.knownHint
                }
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />
        </Panel>
        <TextAreaField
          label={messages.purchase.note}
          error={formState.errors.note?.message}
          {...register('note')}
        />
        {formState.errors.items ? (
          <p role="alert" className="font-semibold text-destructive">
            {formState.errors.items.message}
          </p>
        ) : null}
      </div>
      <CostSummary modelId={modelId} cost={cost} />
    </div>
  )
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="panel flex flex-col gap-4 px-5 py-5">
      <h2 className="title text-2xl">{title}</h2>
      {children}
    </section>
  )
}

type UnusedToggleProps = {
  label: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}

function UnusedToggle({ label, isOn, onChange }: UnusedToggleProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-semibold">
      {label}
      <input
        type="checkbox"
        className="toggle outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
        checked={isOn}
        onChange={({ target }) => onChange(target.checked)}
      />
    </label>
  )
}
