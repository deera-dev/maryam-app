import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { colorColumn, sizeColumn } from '@/shared/list/goods-columns'
import type { ListTable } from '@/shared/list/list-table'
import { RecordTable } from '@/shared/list/record-table'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { type Delivery, type Settlement, settleDifference } from './delivery-requests'
import { type DeliveryDifference, openDifferences } from './describe-delivery'

const texts = messages.delivery

function describeReason({ reason, reason_note }: DeliveryDifference) {
  return reason_note ?? (reason && messages.stockDifference.reasons[reason])
}

function differenceTable(delivery: Delivery): ListTable<DeliveryDifference, never> {
  return {
    label: messages.cutting.code,
    name: ({ code }) => code,
    action: (difference) => (
      <SettledDifference delivery={delivery} difference={difference} />
    ),
    columns: [
      {
        id: 'reason',
        label: messages.salesReturn.reasonShort,
        text: describeReason,
        hasOwnLine: true,
      },
      colorColumn({ text: ({ color_name }) => color_name, isLong: true }),
      sizeColumn({ text: ({ size_name }) => size_name }),
      { id: 'sent', label: texts.statuses.sent, amount: ({ sent }) => sent },
      {
        id: 'received',
        label: texts.statuses.received,
        amount: ({ received }) => received,
      },
    ],
  }
}

export function DeliveryDifferences({ delivery }: { delivery: Delivery }) {
  const differences = openDifferences(delivery.models)
  if (differences.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{messages.stockCount.difference}</h2>
      {delivery.can_settle ? <p>{texts.settleHint}</p> : null}
      <RecordTable
        label={messages.stockCount.difference}
        rows={differences}
        table={differenceTable(delivery)}
      />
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
