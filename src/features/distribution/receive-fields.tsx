import type { UseFormReturn } from 'react-hook-form'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PiecesGroup } from '@/shared/stock/pieces-group'
import { ReasonFields } from '@/shared/stock/reason-fields'
import { readTypedPieces } from '@/shared/stock/typed-pieces'
import { Button } from '@/shared/ui/button'
import type { DeliveredModel } from './delivery-requests'
import { describeAmounts, groupItems, openDifferences } from './describe-delivery'
import { readReceived, receivedGroup } from './receive-rules'

const texts = messages.delivery

type Typed = { received: string; reasons: string }
type ReceiveFieldsProps = {
  form: UseFormReturn<Typed, unknown, unknown>
  models: DeliveredModel[]
}

export function ReceiveFields({ form, models }: ReceiveFieldsProps) {
  const { watch, setValue, formState } = form
  const content = watch('received')
  const typed = readTypedPieces(content)[receivedGroup] ?? {}
  const received = readReceived(content)
  const write = (next: Record<string, string>) =>
    setValue('received', JSON.stringify({ [receivedGroup]: next }), {
      shouldValidate: formState.isSubmitted,
    })
  const differences = openDifferences(
    models.map((model) => ({
      ...model,
      items: model.items.map((item) => ({
        ...item,
        received: received.get(item.id) ?? null,
      })),
    })),
  ).filter((item) => !Number.isNaN(item.received))

  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-5">
      <p>{texts.receiveHint}</p>
      <Button
        variant="outline"
        onClick={() =>
          write(
            Object.fromEntries(
              models.flatMap(({ items }) =>
                items.map(({ id, sent }) => [id, String(sent)]),
              ),
            ),
          )
        }
      >
        {texts.allMatch}
      </Button>
      {models.map((model) => (
        <section
          key={model.id}
          aria-label={model.code}
          className="flex w-full min-w-0 flex-col gap-4 border-t pt-5"
        >
          <h2 className="title break-words text-2xl">
            {[model.code, model.period_label].filter(Boolean).join(' · ')}
          </h2>
          {groupItems(model.items).map(({ name, sizes }) => (
            <PiecesGroup
              key={name}
              name={name}
              sizes={sizes.map(({ id, size_name, sent }) => ({
                id,
                name: size_name,
                hint: texts.sentAmount.replace('{amount}', formatNumber(sent)),
              }))}
              typed={typed}
              onChange={write}
            />
          ))}
        </section>
      ))}
      {formState.errors.received?.message ? (
        <p role="alert" className="text-destructive">
          {formState.errors.received.message}
        </p>
      ) : null}
      {differences.length > 0 ? (
        <section className="flex w-full min-w-0 flex-col gap-4 border-t pt-5">
          <h2 className="title text-2xl">{messages.stockCount.difference}</h2>
          <ReasonFields
            differences={differences.map(({ id, name, sent, received: came }) => ({
              id,
              name,
              amounts: describeAmounts(sent, came),
            }))}
            value={watch('reasons')}
            error={formState.errors.reasons?.message}
            onChange={(reasons) =>
              setValue('reasons', reasons, { shouldValidate: formState.isSubmitted })
            }
          />
        </section>
      ) : null}
    </div>
  )
}
