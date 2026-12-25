import { cn } from '@/shared/cn'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { PrintedCard } from './card-requests'

const texts = messages.printCards

type CardSheetProps = { card: PrintedCard; brandName: string; qr: string }

export function CardSheet({ card, brandName, qr }: CardSheetProps) {
  const rows = [
    [texts.day, formatDay(card.taken_on)],
    [texts.cutter, card.cutter_name],
    [texts.model, `${card.model_code} · ${card.period_label}`],
    [texts.size, card.size_name],
    [
      texts.color,
      card.colors
        .map(({ name, quantity }) =>
          card.colors.length > 1 ? `${name} ${formatNumber(quantity)}` : name,
        )
        .join(', '),
    ],
    [texts.quantity, formatNumber(card.quantity)],
  ] as const

  return (
    <article
      data-print-sheet
      aria-label={card.number}
      className="flex h-[100mm] w-[60mm] shrink-0 break-after-page flex-col overflow-hidden bg-paper p-[4mm] text-shade last:break-after-auto"
    >
      <header className="flex items-center justify-between gap-[2mm] border-current border-b-[0.4mm] pb-[1mm]">
        <span className="min-w-0 truncate font-bold text-[4.4mm] leading-tight">
          {brandName}
        </span>
        <span className="flex size-[6mm] shrink-0 items-center justify-center border-[0.4mm] border-current font-bold text-[3.8mm]">
          {card.wage_level ? texts.levels[card.wage_level] : ''}
        </span>
      </header>
      <dl className="mt-[1mm]">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline gap-[1.5mm] border-current border-b-[0.1mm] border-dotted py-[0.3mm]"
          >
            <dt className="w-[14mm] shrink-0 text-[2.6mm]">{label}</dt>
            <dd
              className={cn(
                'min-w-0 flex-1 break-words font-bold leading-tight',
                label === texts.color
                  ? 'line-clamp-4 text-[3mm]'
                  : 'truncate text-[3.6mm]',
              )}
            >
              {value}
            </dd>
          </div>
        ))}
        <Handwritten label={texts.sewer} value={card.maker_name} />
        <Handwritten label={texts.code} value={card.maker_code} />
      </dl>
      <div className="mt-auto flex items-end gap-[2.5mm]">
        <img src={qr} alt={`QR ${card.number}`} className="size-[24mm] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-[1.5mm]">
          <p className="break-words font-bold text-[3.4mm] leading-tight">
            {card.number}
          </p>
          <p className="h-[11mm] border-[0.2mm] border-current px-[1mm] text-[2.4mm]">
            {texts.signature}
          </p>
        </div>
      </div>
    </article>
  )
}

function Handwritten({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex h-[8mm] items-end gap-[1.5mm] border-current border-b-[0.3mm] pb-[0.5mm]">
      <dt className="w-[14mm] shrink-0 text-[2.6mm]">{label}</dt>
      <dd className="min-w-0 flex-1 truncate font-bold text-[3.6mm]">{value}</dd>
    </div>
  )
}
