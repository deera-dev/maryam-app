import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { DeliveredModel } from './delivery-requests'
import { describeSent, groupItems } from './describe-delivery'

export function DeliveredModels({ models }: { models: DeliveredModel[] }) {
  return (
    <ul aria-label={messages.delivery.goods} className="flex flex-col gap-3">
      {models.map((model) => (
        <li key={model.id} className="panel flex flex-col gap-2 p-4">
          <span className="flex flex-wrap justify-between gap-x-4 font-bold">
            <span className="min-w-0 break-words text-lg">
              {[model.code, model.period_label].filter(Boolean).join(' · ')}
            </span>
            <span>{formatPieces(model.sent)}</span>
          </span>
          {groupItems(model.items).map(({ name, sizes }) => (
            <span key={name} className="flex flex-col">
              <span className="break-words font-semibold">{name}</span>
              <span className="break-words text-muted-foreground">
                {describeSent(sizes).join(' · ')}
              </span>
            </span>
          ))}
        </li>
      ))}
    </ul>
  )
}
