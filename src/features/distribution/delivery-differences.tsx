import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { type Delivery, type Settlement, settleDifference } from './delivery-requests'
import {
  type DeliveryDifference,
  describeAmounts,
  openDifferences,
} from './describe-delivery'

const texts = messages.delivery

export function DeliveryDifferences({ delivery }: { delivery: Delivery }) {
  const differences = openDifferences(delivery.models)
  if (differences.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{messages.stockCount.difference}</h2>
      {delivery.can_settle ? <p>{texts.settleHint}</p> : null}
      <ul aria-label={messages.stockCount.difference} className="flex flex-col gap-3">
        {differences.map((difference) => (
          <li key={difference.id} className="panel flex flex-col gap-2 p-4">
            <span className="break-words font-bold">{difference.name}</span>
            <span className="break-words text-muted-foreground">
              {[
                describeAmounts(difference.sent, difference.received),
                difference.reason_note ??
                  (difference.reason &&
                    messages.stockDifference.reasons[difference.reason]),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <SettledDifference delivery={delivery} difference={difference} />
          </li>
        ))}
      </ul>
    </section>
  )
}

type SettledDifferenceProps = { delivery: Delivery; difference: DeliveryDifference }

function SettledDifference({ delivery, difference }: SettledDifferenceProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const kind = difference.received < difference.sent ? 'missing' : 'extra'
  const settling = useMutation({
    mutationFn: (settlement: Settlement) =>
      settleDifference(client, delivery.id, difference.id, settlement),
    onSettled: () => refreshRecords(queryClient),
  })

  if (difference.settlement) {
    return (
      <span className="break-words font-semibold">
        {[texts.settled[kind][difference.settlement], difference.settled_by_name]
          .filter(Boolean)
          .join(', ')}
      </span>
    )
  }
  if (!delivery.can_settle) {
    return <span className="font-semibold">{texts.unsettled}</span>
  }
  return (
    <>
      <span className="flex flex-wrap gap-2 pt-1">
        {(['back_at_sender', 'accepted'] as const).map((settlement) => (
          <Button
            key={settlement}
            variant="outline"
            size="sm"
            pending={settling.isPending && settling.variables === settlement}
            disabled={settling.isPending}
            onClick={() => settling.mutate(settlement)}
          >
            {texts.settle[kind][settlement].replace('{from}', delivery.from_name)}
          </Button>
        ))}
      </span>
      <FormError error={settling.error} />
    </>
  )
}
