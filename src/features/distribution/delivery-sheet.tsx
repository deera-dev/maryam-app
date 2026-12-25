import { MaryamMark } from '@/shared/brand/maryam-mark'
import { formatDayAndTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { Delivery } from './delivery-requests'
import { describeSent, groupItems } from './describe-delivery'

const texts = messages.delivery

type Sender = {
  address: string | null
  whatsapp_number: string | null
  document_footer: string | null
} | null

type DeliverySheetProps = { delivery: Delivery; brandName: string; sender: Sender }

export function DeliverySheet({ delivery, brandName, sender }: DeliverySheetProps) {
  return (
    <article
      aria-label={delivery.document_number}
      className="mb-10 flex max-w-3xl flex-col gap-6 rounded-card bg-paper p-5 text-shade sm:p-8 print:mb-0 print:max-w-none print:rounded-none print:p-0"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-current border-b-2 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <MaryamMark className="h-14 shrink-0" />
          <div className="min-w-0">
            <p className="break-words font-bold text-lg">{brandName}</p>
            {[sender?.address, sender?.whatsapp_number].filter(Boolean).map((line) => (
              <p key={line} className="whitespace-pre-line break-words text-base">
                {line}
              </p>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-bold text-2xl">{texts.title}</h2>
          <p className="font-bold">{delivery.document_number}</p>
          <p className="text-base">{formatDayAndTime(delivery.created_at)}</p>
        </div>
      </header>
      <dl className="grid grid-cols-2 gap-4">
        <div className="min-w-0">
          <dt className="text-base">{texts.from}</dt>
          <dd className="break-words font-bold">{delivery.from_name}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-base">{texts.to}</dt>
          <dd className="break-words font-bold">{delivery.to_name}</dd>
          {delivery.to_address ? (
            <dd className="whitespace-pre-line break-words text-base">
              {delivery.to_address}
            </dd>
          ) : null}
        </div>
      </dl>
      <div>
        {delivery.models.map((model) => (
          <section
            key={model.id}
            className="break-inside-avoid border-current border-b py-3"
          >
            <h3 className="flex flex-wrap justify-between gap-x-4 font-bold">
              <span>{`${model.code} · ${model.period_name.slice(-2)}`}</span>
              <span>{formatPieces(model.sent)}</span>
            </h3>
            {groupItems(model.items).map(({ name, sizes, sent }) => (
              <p key={name} className="flex justify-between gap-4 pt-1 text-base">
                <span className="min-w-0 break-words">
                  {`${name}: ${describeSent(sizes).join(', ')}`}
                </span>
                <span className="shrink-0">{formatPieces(sent)}</span>
              </p>
            ))}
          </section>
        ))}
        <p className="flex justify-between gap-4 pt-3 font-bold text-lg">
          <span>{messages.purchase.total}</span>
          <span>{formatPieces(delivery.quantity)}</span>
        </p>
      </div>
      {delivery.note ? <p className="break-words">{delivery.note}</p> : null}
      <div className="grid break-inside-avoid grid-cols-2 gap-6 pt-2 text-center text-base">
        {[texts.signatures.sent, texts.signatures.received].map((label) => (
          <p key={label} className="border-current border-b pb-20">
            {label}
          </p>
        ))}
      </div>
      {sender?.document_footer ? (
        <p className="whitespace-pre-line break-words text-center text-base">
          {sender.document_footer}
        </p>
      ) : null}
    </article>
  )
}
