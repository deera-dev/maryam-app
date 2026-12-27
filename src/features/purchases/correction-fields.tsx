import type { UseFormReturn } from 'react-hook-form'
import { formatNumber } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import {
  isPricedByTotal,
  keptLine,
  readCorrection,
  readTypedLines,
  type TypedLine,
} from './corrected-lines'
import type { CorrectionInput, CorrectionOutput } from './correction-rules'
import { nameOfLine, type PurchaseLine, unitOf } from './purchase-lines'
import type { Purchase } from './purchase-requests'

const texts = messages.purchaseCorrection

type CorrectionFieldsProps = {
  form: UseFormReturn<CorrectionInput, unknown, CorrectionOutput>
  purchase: Purchase
}

export function CorrectionFields({ form, purchase }: CorrectionFieldsProps) {
  const { control, register, formState, setValue, watch } = form
  const { errors, isSubmitted } = formState
  const content = watch('lines')
  const typed = readTypedLines(content)
  const { problems } = readCorrection(purchase, content)

  function change(line: PurchaseLine, changes: Partial<TypedLine>) {
    const entered = { ...(typed[line.id] ?? keptLine(purchase, line)), ...changes }
    setValue('lines', JSON.stringify({ ...typed, [line.id]: entered }), {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    })
  }

  return (
    <>
      <p>{purchase.payment === 'opening' ? texts.openingBody : texts.body}</p>
      {purchase.lines.map((line) => (
        <LineFields
          key={line.id}
          line={line}
          priceLabel={
            isPricedByTotal(purchase)
              ? messages.purchase.total
              : messages.openingMaterial.pricePer.replace('{unit}', unitOf(line))
          }
          typed={typed[line.id] ?? keptLine(purchase, line)}
          problems={isSubmitted ? problems[line.id] : undefined}
          onChange={(changes) => change(line, changes)}
        />
      ))}
      {errors.lines ? (
        <p role="alert" className="text-destructive">
          {errors.lines.message}
        </p>
      ) : null}
      {purchase.payment === 'opening' ? null : (
        <ChoiceField
          table="suppliers"
          label={messages.purchase.supplier}
          control={control}
          name="supplier_id"
        />
      )}
      {purchase.payment === 'credit' ? (
        <FormField
          label={messages.purchase.dueDate}
          type="date"
          min={purchase.purchased_on}
          error={errors.due_date?.message}
          {...register('due_date')}
        />
      ) : null}
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
      <FormField
        label={messages.void.reason}
        autoComplete="off"
        maxLength={500}
        error={errors.reason?.message}
        {...register('reason')}
      />
    </>
  )
}

type LineFieldsProps = {
  line: PurchaseLine
  priceLabel: string
  typed: TypedLine
  problems: Partial<Record<keyof TypedLine, string>> | undefined
  onChange: (changes: Partial<TypedLine>) => void
}

function LineFields({ line, priceLabel, typed, problems, onChange }: LineFieldsProps) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-3 break-words font-bold">
        {joinFacts([nameOfLine(line), line.code])}
      </legend>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={`${messages.purchase.quantity} (${unitOf(line)})`}
          inputMode="decimal"
          autoComplete="off"
          hint={
            line.used > 0
              ? texts.used.replace('{quantity}', formatNumber(line.used))
              : undefined
          }
          error={problems?.quantity}
          value={typed.quantity}
          onChange={({ target }) => onChange({ quantity: target.value })}
        />
        <MoneyField
          label={priceLabel}
          error={problems?.price}
          value={typed.price}
          onChange={(price) => onChange({ price })}
        />
      </div>
    </fieldset>
  )
}
