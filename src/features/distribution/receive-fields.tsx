import type { UseFormReturn } from 'react-hook-form'
import { messages } from '@/shared/messages'
import { ReasonFields } from '@/shared/stock/reason-fields'
import { readReceived } from '@/shared/stock/received-amounts'
import { ReceivedGoods } from '@/shared/stock/received-goods'
import type { DeliveredModel } from './delivery-requests'
import { describeAmounts, openDifferences, sentModels } from './describe-delivery'

const texts = messages.delivery

type Typed = { received: string; reasons: string }
type ReceiveFieldsProps = {
  form: UseFormReturn<Typed, unknown, unknown>
  models: DeliveredModel[]
}

export function ReceiveFields({ form, models }: ReceiveFieldsProps) {
  const { watch, setValue, formState } = form
  const content = watch('received')
  const received = readReceived(content)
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
      <ReceivedGoods
        models={sentModels(models)}
        hint={texts.receiveHint}
        sentText={texts.sentAmount}
        value={content}
        error={formState.errors.received?.message}
        onChange={(next) =>
          setValue('received', next, { shouldValidate: formState.isSubmitted })
        }
      />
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
